import os
import secrets
import unittest
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
from unittest.mock import patch
from fastapi.testclient import TestClient
from . import store
from .main import app, login_attempts
from .ai_agent import SoapAgent

class StudioApiTests(unittest.TestCase):
    def setUp(self):
        self.test_path = Path(__file__).parent / 'data' / f'test-{secrets.token_hex(12)}.db'
        self.old_path = store.DB_PATH
        store.DB_PATH = self.test_path
        store.initialize()
        self.env = patch.dict(os.environ, {'ADMIN_PASSWORD':'test-password-for-studio'})
        self.env.start()
        login_attempts.clear()
        self.client = TestClient(app)
        self.visitor = self.client.post('/api/visitor').json()['token']
        self.headers = {'Authorization':f'Bearer {self.visitor}'}
        self.admin_token=self.client.post('/api/admin/login', json={'password':'test-password-for-studio'}).json()['token']
        self.admin_headers={'Authorization':f'Bearer {self.admin_token}'}
    def tearDown(self):
        self.client.close()
        self.env.stop()
        store.DB_PATH=self.old_path
        self.test_path.unlink(missing_ok=True)
    def design(self,ident='design-1'):
        return dict(id=ident,ingredients=['olive-oil','lavender'],color='#a5ac81',shape='rounded',wrap='botanical',stamp='NABLUS')
    def test_catalog_has_eighteen_active_blends_without_retired_dead_sea_mud(self):
        result=self.client.get('/api/config').json()
        self.assertEqual(len(result['products']),18)
        self.assertIn('donkey-milk',{p['id'] for p in result['products']})
        self.assertNotIn('dead-sea-mud',{p['id'] for p in result['products']})
    def test_auth_is_required_for_all_admin_data_and_mutations(self):
        self.assertEqual(self.client.get('/api/admin/overview').status_code,401)
        self.assertEqual(self.client.get('/api/admin/overview',headers=self.headers).status_code,401)
        config=self.client.get('/api/config').json()
        self.assertEqual(self.client.put('/api/admin/config',json=config).status_code,401)
        self.assertEqual(self.client.post('/api/admin/login',json={'password':'incorrect'}).status_code,401)
    def test_duplicate_and_concurrent_save_awards_points_once(self):
        def save(_): return self.client.post('/api/designs',json=self.design(),headers=self.headers).status_code
        with ThreadPoolExecutor(max_workers=4) as pool: statuses=list(pool.map(save,range(6)))
        self.assertTrue(all(status==200 for status in statuses),statuses)
        result=self.client.post('/api/visitor',headers=self.headers).json()
        self.assertEqual(result['points'],60)
        self.assertEqual(len(result['designs']),1)
    def test_visitors_cannot_read_or_overwrite_other_designs(self):
        self.client.post('/api/designs',json=self.design(),headers=self.headers)
        other=self.client.post('/api/visitor').json()['token']
        headers={'Authorization':f'Bearer {other}'}
        self.assertEqual(self.client.post('/api/visitor',headers=headers).json()['designs'],[])
        self.assertEqual(self.client.post('/api/designs',json=self.design(),headers=headers).status_code,409)
    def test_consent_gates_analytics_and_withdrawal_removes_data(self):
        event={'id':'scan-1','type':'qr_scanned','productId':'fig','campaign':'factory'}
        self.assertEqual(self.client.post('/api/events',json=event,headers=self.headers).status_code,403)
        self.client.post('/api/consent',json={'consent':True},headers=self.headers)
        self.assertEqual(self.client.post('/api/events',json=event,headers=self.headers).status_code,200)
        self.client.post('/api/designs',json=self.design(),headers=self.headers)
        overview=self.client.get('/api/admin/overview',headers=self.admin_headers).json()
        self.assertEqual(len(overview['events']),1)
        self.assertEqual(len(overview['designs']),1)
        self.client.post('/api/consent',json={'consent':False},headers=self.headers)
        overview=self.client.get('/api/admin/overview',headers=self.admin_headers).json()
        self.assertEqual(overview['events'],[])
        self.assertEqual(overview['designs'],[])
        self.assertEqual(len(self.client.post('/api/visitor',headers=self.headers).json()['designs']),1)
    def test_review_cannot_be_rewarded_twice_and_moderation_is_protected(self):
        review={'productId':'fig','rating':5,'text':'Beautiful packaging'}
        self.assertEqual(self.client.post('/api/reviews',json=review,headers=self.headers).status_code,200)
        self.assertEqual(self.client.post('/api/reviews',json=review,headers=self.headers).status_code,409)
        self.assertEqual(self.client.post('/api/visitor',headers=self.headers).json()['points'],15)
        row=self.client.get('/api/admin/overview',headers=self.admin_headers).json()['reviews'][0]
        self.assertEqual(self.client.patch('/api/admin/reviews/'+row['id']).status_code,401)
        self.client.patch('/api/admin/reviews/'+row['id'],headers=self.admin_headers)
        self.assertTrue(self.client.get('/api/admin/overview',headers=self.admin_headers).json()['reviews'][0]['reviewed'])
    def test_redemption_is_atomic_and_requires_balance(self):
        self.assertEqual(self.client.post('/api/rewards/redeem',headers=self.headers).status_code,400)
        for i in range(2): self.client.post('/api/designs',json=self.design(f'design-{i}'),headers=self.headers)
        result=self.client.post('/api/rewards/redeem',headers=self.headers)
        self.assertEqual(result.status_code,200)
        self.assertEqual(result.json()['points'],0)
        self.assertTrue(result.json()['prototype_reward'])
        self.assertEqual(self.client.post('/api/rewards/redeem',headers=self.headers).status_code,409)
    def test_hiding_products_changes_catalog_and_agent_recommendations(self):
        config=self.client.get('/api/config').json()
        for product in config['products']:
            if product['id']=='lavender': product['active']=False
        self.assertEqual(self.client.put('/api/admin/config',json=config,headers=self.admin_headers).status_code,200)
        self.assertNotIn('lavender',{p['id'] for p in self.client.get('/api/config').json()['products']})
        self.assertNotIn('lavender',{p['id'] for p in SoapAgent.recommend(['lavender'],'en')})
        self.assertEqual(self.client.post('/api/designs',json=self.design(),headers=self.headers).status_code,400)
        self.assertTrue(self.client.get('/api/admin/overview',headers=self.admin_headers).json()['audit'])
    def test_invalid_config_and_payloads_are_rejected(self):
        config=self.client.get('/api/config').json()
        config['settings']['rewardCost']=0
        self.assertEqual(self.client.put('/api/admin/config',json=config,headers=self.admin_headers).status_code,422)
        design=self.design();design['ingredients']=['lavender','lavender']
        self.assertEqual(self.client.post('/api/designs',json=design,headers=self.headers).status_code,400)
    def test_local_guide_and_review_heuristic_are_labeled(self):
        agent=SoapAgent();agent.api_key=''
        self.assertIn('keyword_heuristic',str(agent.analyze_review('The smell is great','en')))
        self.assertEqual(agent.analyze_review('The smell is great','en')['sentiment'],'positive')
        self.assertIn('نموذجاً محلياً',agent._local_answer('مرحبا','ar',[]))
        self.assertIn('five full circles',agent._local_answer('How do I play the soap game?','en',[]))
        self.assertIn('خمس دوائر',agent._local_answer('كيف ألعب اللعبة؟','ar',[]))
    def test_game_progress_events_require_consent_and_stay_distinct_from_craft_steps(self):
        event={'id':'game-level-private','type':'game_level_completed','stage':0,'language':'en'}
        self.assertEqual(self.client.post('/api/events',json=event,headers=self.headers).status_code,403)
        with store.db() as con:
            self.assertEqual(con.execute('SELECT count(*) FROM events').fetchone()[0],0)
        self.client.post('/api/consent',json={'consent':True},headers=self.headers)
        for index,kind in enumerate(['game_started','game_level_completed','game_won']):
            self.assertEqual(self.client.post('/api/events',json={'id':f'game-event-{index}','type':kind,'stage':0},headers=self.headers).status_code,200)
        with store.db() as con:
            values=[row['value'] for row in con.execute('SELECT value FROM events')]
        self.assertEqual(len(values),3)
        self.assertFalse(any('stage_completed' in value for value in values))
    def test_project_brief_persists_without_becoming_public(self):
        config=self.client.get('/api/admin/overview',headers=self.admin_headers).json()
        config['settings'].update(projectProductId='fig',projectAudience='Evidence-based audience draft',projectChallenge='Ingredient clarity',projectEvidence='Interview codes only; research draft',projectGoal=20,projectVideos=2)
        self.assertEqual(self.client.put('/api/admin/config',json=config,headers=self.admin_headers).status_code,200)
        store.initialize()
        saved=self.client.get('/api/admin/overview',headers=self.admin_headers).json()['settings']
        self.assertEqual(saved['projectAudience'],'Evidence-based audience draft')
        self.assertEqual(saved['projectVideos'],2)
        public=self.client.get('/api/config').json()['settings']
        self.assertFalse(any(key.startswith('project') for key in public))
        self.assertIn('storyHeadlineEn',public)

    def test_story_edits_persist_and_are_used_by_the_guide(self):
        config=self.client.get('/api/admin/overview',headers=self.admin_headers).json()
        config['settings']['storyLeadEn']='A company-approved introduction.'
        self.assertEqual(self.client.put('/api/admin/config',json=config,headers=self.admin_headers).status_code,200)
        self.assertEqual(self.client.get('/api/config').json()['settings']['storyLeadEn'],'A company-approved introduction.')
        self.assertIn('A company-approved introduction.',SoapAgent._run_tool('get_soap_story',{},'en')['story'])

    def test_campaign_attribution_is_saved_and_validated(self):
        design=self.design();design['campaign']='factory'
        saved=self.client.post('/api/designs',json=design,headers=self.headers)
        self.assertEqual(saved.status_code,200)
        self.assertEqual(saved.json()['designs'][0]['campaign'],'factory')
        design=self.design('unknown-campaign');design['campaign']='missing'
        self.assertEqual(self.client.post('/api/designs',json=design,headers=self.headers).status_code,400)

    def test_legacy_configuration_receives_new_defaults_without_overwriting_edits(self):
        config=store.config()
        config['settings']={key:value for key,value in config['settings'].items() if key not in store.EXPERIENCE_DEFAULTS}
        config['settings']['titleEn']='An existing company title'
        import json
        with store.db() as con: con.execute('UPDATE config SET value=? WHERE id=1',(json.dumps(config),))
        migrated=store.config()['settings']
        self.assertEqual(migrated['titleEn'],'An existing company title')
        self.assertTrue(migrated['storyHeadlineEn'])
        self.assertEqual(migrated['projectProductId'],'')

    def test_company_video_url_is_saved_and_rejects_unsafe_sources(self):
        config=self.client.get('/api/admin/overview',headers=self.admin_headers).json()
        config['settings']['storyVideoUrl']='https://media.example/nablus-intro.mp4'
        self.assertEqual(self.client.put('/api/admin/config',json=config,headers=self.admin_headers).status_code,200)
        self.assertEqual(self.client.get('/api/config').json()['settings']['storyVideoUrl'],'https://media.example/nablus-intro.mp4')
        for url in ['javascript:alert(1)','file:///etc/passwd','https://name:password@example.com/video.mp4','http://[bad']:
            config['settings']['storyVideoUrl']=url
            self.assertEqual(self.client.put('/api/admin/config',json=config,headers=self.admin_headers).status_code,400)

    def test_logout_revokes_session(self):
        self.client.post('/api/admin/logout',headers=self.admin_headers)
        self.assertEqual(self.client.get('/api/admin/overview',headers=self.admin_headers).status_code,401)
    def test_cors_only_accepts_configured_origins(self):
        response=self.client.options('/api/designs',headers={'Origin':'https://untrusted.example','Access-Control-Request-Method':'POST'})
        self.assertNotIn('access-control-allow-origin',response.headers)

    def test_factory_metadata_and_idempotent_rewards(self):
        design=self.design('craft-api-check')
        design['craft']=dict(version=1,gameId=design['id'],varietyId='lavender',skillPoints=880,stageTimesMs=[15000]*7,achievement='Master Soap Maker',packagingStyle='premium',color='#b49a5b',pattern='tiles',labelStyle='arched',ribbonStyle='gold',personalName='Noura',stampStyle='initials',stampText='NR')
        first=self.client.post('/api/designs',json=design,headers=self.headers)
        self.assertEqual(first.status_code,200)
        self.assertGreater(first.json()['points_awarded'],0)
        second=self.client.post('/api/designs',json=design,headers=self.headers)
        self.assertEqual(second.json()['points_awarded'],0)
        self.assertEqual(second.json()['points'],first.json()['points'])
        saved=second.json()['designs'][0]['craft']
        self.assertEqual(saved,design['craft'])
        design['craft']['varietyId']='lemon'
        self.assertEqual(self.client.post('/api/designs',json=design,headers=self.headers).status_code,400)
        design['craft']['varietyId']='lavender'
        design['craft']['stageTimesMs']=[100]
        self.assertEqual(self.client.post('/api/designs',json=design,headers=self.headers).status_code,422)

    def test_factory_events_require_consent_and_keep_durations(self):
        event=dict(id='factory-event-1',type='stage_completed',gameId='craft-api-check',varietyId='lemon',stage=2,durationMs=18600,ingredients=['olive-oil','lemon'])
        self.assertEqual(self.client.post('/api/events',json=event,headers=self.headers).status_code,403)
        self.client.post('/api/consent',json={'consent':True},headers=self.headers)
        self.assertEqual(self.client.post('/api/events',json=event,headers=self.headers).status_code,200)
        data=self.client.get('/api/admin/overview',headers=self.admin_headers).json()
        self.assertEqual(data['events'][0]['durationMs'],18600)
        self.assertEqual(data['events'][0]['varietyId'],'lemon')
        event.update(id='factory-invalid',stage=7)
        self.assertEqual(self.client.post('/api/events',json=event,headers=self.headers).status_code,422)
        self.client.post('/api/consent',json={'consent':False},headers=self.headers)
        data=self.client.get('/api/admin/overview',headers=self.admin_headers).json()
        self.assertFalse(data['events'])

    def test_factory_three_varieties_and_base_are_retained(self):
        design=self.design('craft-three-varieties')
        design['ingredients']=['olive-oil','lavender','lemon','mint']
        design['craft']=dict(version=1,gameId=design['id'],varietyId='lavender',varietyIds=['lavender','lemon','mint'],skillPoints=880,stageTimesMs=[15000]*7,achievement='Master Soap Maker',packagingStyle='premium',color='#b49a5b',pattern='tiles',labelStyle='arched',ribbonStyle='gold',personalName='Noura',stampStyle='initials',stampText='NR')
        saved=self.client.post('/api/designs',json=design,headers=self.headers)
        self.assertEqual(saved.status_code,200,saved.text)
        self.assertEqual(saved.json()['designs'][0]['craft'],design['craft'])
        self.assertEqual(saved.json()['designs'][0]['ingredients'],design['ingredients'])
        ledger=self.client.get('/api/admin/overview',headers=self.admin_headers).json()['rewardSummary']
        self.assertEqual(next(row['points'] for row in ledger['sources'] if row['source']=='factory_saved'),60)
        self.assertGreater(saved.json()['points_awarded'],0)
        self.assertEqual(self.client.post('/api/designs',json=design,headers=self.headers).json()['points_awarded'],0)
        for ids,status in [(['lavender','lemon','mint','fig'],422),(['lavender','lavender'],422),(['lemon','lavender','mint'],422),(['lavender','missing'],400)]:
            design['craft']['varietyIds']=ids
            self.assertEqual(self.client.post('/api/designs',json=design,headers=self.headers).status_code,status)
        design['craft']['varietyIds']=['lavender','lemon','mint']
        design['ingredients']=['olive-oil','lavender','lemon']
        self.assertEqual(self.client.post('/api/designs',json=design,headers=self.headers).status_code,400)
        design['ingredients']=['olive-oil','lavender','lemon','mint']
        del design['craft']['varietyIds']
        self.assertEqual(self.client.post('/api/designs',json=design,headers=self.headers).status_code,422)
        del design['craft']
        self.assertEqual(self.client.post('/api/designs',json=design,headers=self.headers).status_code,422)

    def test_factory_blend_events_keep_three_varieties(self):
        self.client.post('/api/consent',json={'consent':True},headers=self.headers)
        event=dict(id='blend-event',type='soap_selected',gameId='craft-blend',varietyId='lavender',varietyIds=['lavender','lemon','mint'],ingredients=['olive-oil','lavender','lemon','mint'])
        self.assertEqual(self.client.post('/api/events',json=event,headers=self.headers).status_code,200)
        data=self.client.get('/api/admin/overview',headers=self.admin_headers).json()
        self.assertEqual(data['events'][0]['varietyIds'],event['varietyIds'])
        for ids,status in [(['lavender','lemon','mint','fig'],422),(['lavender','lavender'],400),(['missing'],400)]:
            event['varietyIds']=ids
            self.assertEqual(self.client.post('/api/events',json=event,headers=self.headers).status_code,status)
        event['varietyIds']=[];event['ingredients']=['olive-oil']
        self.assertEqual(self.client.post('/api/events',json=event,headers=self.headers).status_code,200)

    def test_reward_ledger_carries_forward_old_balances_once(self):
        old='legacy-reward-account'
        with store.db() as con: con.execute('INSERT INTO visitors VALUES(?,0,315,1)',(old,))
        store.initialize();store.initialize()
        summary=self.client.get('/api/admin/overview',headers=self.admin_headers).json()['rewardSummary']
        self.assertEqual(summary['balance'],315)
        self.assertEqual(summary['openingBalance'],315)
        self.assertEqual(summary['earnedTracked'],0)
        self.assertEqual(summary['redemptions'],1)
        with store.db() as con:
            self.assertEqual(con.execute('SELECT points,redeemed FROM visitors WHERE token=?',(old,)).fetchone()['points'],315)
            self.assertEqual(con.execute("SELECT count(*) FROM reward_ledger WHERE visitor=? AND source='opening_balance'",(old,)).fetchone()[0],1)
        self.client.post('/api/designs',json=self.design('new-ledger-design'),headers=self.headers)
        self.client.post('/api/designs',json=self.design('new-ledger-design'),headers=self.headers)
        self.client.post('/api/designs',json=self.design('second-ledger-design'),headers=self.headers)
        self.client.post('/api/rewards/redeem',headers=self.headers)
        summary=self.client.get('/api/admin/overview',headers=self.admin_headers).json()['rewardSummary']
        self.assertEqual(summary['balance'],315)
        self.assertEqual(summary['earnedTracked'],120)
        self.assertEqual(summary['spentTracked'],120)
        self.assertEqual(summary['redemptions'],2)
        self.assertEqual(summary['balance'],summary['openingBalance']+summary['earnedTracked']-summary['spentTracked'])
        store.initialize()
        self.assertEqual(store.reward_summary()['openingBalance'],315,'Restarts do not relabel tracked earnings as old balances')

    def test_reward_ledger_uses_actual_rates_and_is_independent_of_consent(self):
        self.client.post('/api/designs',json=self.design('rate-before'),headers=self.headers)
        config=self.client.get('/api/admin/overview',headers=self.admin_headers).json()
        config['settings']['pointsPerDesign']=75
        self.client.put('/api/admin/config',json=config,headers=self.admin_headers)
        self.client.post('/api/designs',json=self.design('rate-after'),headers=self.headers)
        self.client.post('/api/reviews',json={'productId':'fig','rating':5,'text':'Great packaging'},headers=self.headers)
        summary=self.client.get('/api/admin/overview',headers=self.admin_headers).json()['rewardSummary']
        self.assertEqual(summary['balance'],150)
        self.assertEqual(summary['earnedTracked'],150)
        self.assertEqual(next(s['points'] for s in summary['sources'] if s['source']=='earlier_saved'),135)
        self.client.post('/api/consent',json={'consent':False},headers=self.headers)
        result=self.client.get('/api/admin/overview',headers=self.admin_headers).json()
        self.assertEqual(result['designs'],[])
        self.assertEqual(result['rewardSummary']['balance'],150)
        config['settings']['rewardsEnabled']=False
        self.client.put('/api/admin/config',json=config,headers=self.admin_headers)
        self.client.post('/api/designs',json=self.design('paused-rewards'),headers=self.headers)
        self.assertEqual(store.reward_summary()['earnedTracked'],150)

if __name__=='__main__': unittest.main()
