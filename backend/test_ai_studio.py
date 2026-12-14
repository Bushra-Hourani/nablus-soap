import asyncio
import json
import os
import secrets
import time
import unittest
from pathlib import Path
from unittest.mock import patch, AsyncMock
import httpx
from fastapi.testclient import TestClient
from . import store
from .main import app, studio, login_attempts, ai_attempts
from .ai_studio import StudioAI, CreativeDraft, DesignRequest, company_evidence

class AIStudioTests(unittest.TestCase):
    def setUp(self):
        self.old_path=store.DB_PATH
        self.test_path=Path(__file__).parent/'data'/f'ai-test-{secrets.token_hex(12)}.db'
        store.DB_PATH=self.test_path
        store.initialize()
        self.env=patch.dict(os.environ,{'ADMIN_PASSWORD':'test-ai-studio-password'})
        self.env.start()
        self.no_provider=patch.object(studio,'key','')
        self.no_provider.start()
        login_attempts.clear()
        ai_attempts.clear()
        self.client=TestClient(app)
        self.visitor=self.client.post('/api/visitor').json()['token']
        self.headers={'Authorization':f'Bearer {self.visitor}'}
        token=self.client.post('/api/admin/login',json={'password':'test-ai-studio-password'}).json()['token']
        self.admin={'Authorization':f'Bearer {token}'}
    def tearDown(self):
        self.client.close()
        self.no_provider.stop()
        self.env.stop()
        store.DB_PATH=self.old_path
        self.test_path.unlink(missing_ok=True)
    def design(self):
        return self.client.post('/api/ai/studio/design',json={'ingredients':['lavender'],'mood':'minimal'},headers=self.headers)
    def test_auth_boundaries(self):
        self.assertEqual(self.client.post('/api/ai/studio/design',json={}).status_code,401)
        self.assertEqual(self.client.post('/api/ai/studio/match',json={}).status_code,401)
        self.assertEqual(self.client.post('/api/admin/ai/studio',json={},headers=self.headers).status_code,401)
        self.assertEqual(self.client.get('/api/admin/ai/runs',headers=self.headers).status_code,401)
    def test_matching_respects_exclusions_and_explains(self):
        result=self.client.post('/api/ai/studio/match',json={'favorites':['lavender'],'avoid':['mint'],'families':['floral']},headers=self.headers).json()
        self.assertEqual(result['mode'],'catalog_rules')
        self.assertEqual(result['items'][0]['id'],'lavender')
        self.assertTrue(result['items'][0]['reasons'])
        self.assertNotIn('mint',[p['id'] for p in result['items']])
        self.assertTrue(all(p['active'] for p in result['items']))
        all_ids=[p['id'] for p in store.catalog()]
        empty=self.client.post('/api/ai/studio/match',json={'avoid':all_ids},headers=self.headers).json()
        self.assertEqual(empty['items'],[])
    def test_design_is_valid_and_labeled_without_key(self):
        result=self.design().json()
        self.assertEqual(result['mode'],'local_rules')
        self.assertFalse(result['provider_connected'])
        self.assertFalse(result['image_generated'])
        self.assertEqual(result['draft']['shape'],'round')
        self.assertEqual(result['draft']['ingredients'],['lavender'])
        self.assertEqual(len(result['draft']['palette']),3)
    def test_unavailable_and_unknown_ingredients_rejected(self):
        with store.db() as con:
            config=store.config()
            next(p for p in config['products'] if p['id']=='mint')['active']=False
            con.execute('UPDATE config SET value=? WHERE id=1',(json.dumps(config),))
        for ident in ['mint','imaginary']:
            response=self.client.post('/api/ai/studio/design',json={'ingredients':[ident]},headers=self.headers)
            self.assertEqual(response.status_code,400)
        self.assertEqual(self.client.post('/api/ai/studio/design',json={'idea':'x'*601},headers=self.headers).status_code,422)
    def test_complete_gift_can_be_saved_without_workshop_and_is_idempotent(self):
        response=self.client.post('/api/ai/studio/design',json={
            'ingredients':['olive-oil','lemon','lavender'],'mood':'gift',
            'idea':'A pink square gift for my best friend who loves lemon and lavender',
        },headers=self.headers)
        self.assertEqual(response.status_code,200)
        result=response.json()
        draft=result['draft']
        self.assertEqual(draft['shape'],'square')
        self.assertEqual(draft['palette'][0],'#c99fa9')
        self.assertIn('friend',draft['gift_message'])
        gift={'title':draft['name'],'message':draft['gift_message'],'palette':draft['palette']}
        design={'id':result['run_id'],'ingredients':draft['ingredients'],'color':draft['palette'][0],
                'shape':draft['shape'],'wrap':draft['wrap'],'stamp':'MAMA','gift':gift}
        for _ in range(2):
            saved=self.client.post('/api/designs',json=design,headers=self.headers)
            self.assertEqual(saved.status_code,200)
        state=saved.json()
        self.assertEqual(len(state['designs']),1)
        self.assertEqual(state['points'],store.config()['settings']['pointsPerDesign'])
        self.assertEqual(state['designs'][0]['gift'],gift)
        self.assertEqual(state['designs'][0]['stamp'],'MAMA')
        with store.db() as con:
            self.assertEqual(con.execute('SELECT count(*) FROM events').fetchone()[0],0)
        design['gift']['palette'][0]='invalid-color'
        self.assertEqual(self.client.post('/api/designs',json=design,headers=self.headers).status_code,422)
    def test_customer_pause_applies_to_both_tools(self):
        config=store.config();config['settings']['assistantEnabled']=False
        with store.db() as con:con.execute('UPDATE config SET value=? WHERE id=1',(json.dumps(config),))
        self.assertEqual(self.design().status_code,403)
        self.assertEqual(self.client.post('/api/ai/studio/match',json={},headers=self.headers).status_code,403)
    def test_empty_evidence_is_not_fabricated(self):
        result=self.client.post('/api/admin/ai/studio',json={'task':'insights','period':7},headers=self.admin).json()
        self.assertEqual(result['evidence']['saved_designs'],0)
        self.assertIsNone(result['evidence']['average_rating'])
        self.assertEqual(result['mode'],'local_rules')
        self.assertIn('not yet',result['draft']['summary'])
        self.assertFalse(result['published'])
    def test_campaign_pack_and_production_slots(self):
        self.assertEqual(self.client.post('/api/admin/ai/studio',json={'task':'campaign','product_id':'nonexistent'},headers=self.admin).status_code,400)
        result=self.client.post('/api/admin/ai/studio',json={'task':'campaign','product_id':'fig'},headers=self.admin).json()
        self.assertTrue(result['requires_review'])
        self.assertFalse(result['published'])
        self.assertEqual(len(result['draft']['hooks']),2)
        self.assertIn('Fig',result['draft']['title'])
        self.assertEqual(len(result['content_plan']),13)
        self.assertEqual(sum(s['format']=='video' for s in result['content_plan']),5)
        self.assertEqual(sum(s['interactive'] for s in result['content_plan']),3)
    def test_campaign_objective_changes_cta(self):
        outputs=[]
        for goal in ['awareness','workshop','product_discovery']:
            result=self.client.post('/api/admin/ai/studio',json={'task':'campaign','product_id':'fig','goal':goal},headers=self.admin).json()
            outputs.append(result['draft']['cta'])
        self.assertEqual(len(set(outputs)),3)
    def test_evidence_obeys_consent_and_counts_actual_feedback(self):
        design={'id':'ai-evidence','ingredients':['lavender'],'color':'#a5ac81','shape':'round','wrap':'minimal','stamp':'NABLUS'}
        self.assertEqual(self.client.post('/api/designs',json=design,headers=self.headers).status_code,200)
        self.assertEqual(company_evidence(7)['saved_designs'],0)
        self.client.post('/api/consent',json={'consent':True},headers=self.headers)
        self.assertEqual(company_evidence(7)['saved_designs'],1)
        self.assertEqual(company_evidence(7)['ingredient_counts'],{'lavender':1})
        response=self.client.post('/api/reviews',json={'id':'review-ai','productId':'lavender','rating':4,'text':'Packaging and scent were lovely'},headers=self.headers)
        self.assertEqual(response.status_code,200)
        evidence=company_evidence(7)
        self.assertEqual(evidence['review_count'],1)
        self.assertEqual(evidence['review_topics'],{'packaging':1,'scent':1})
        self.client.post('/api/consent',json={'consent':False},headers=self.headers)
        self.assertEqual(company_evidence(7)['saved_designs'],0)
    def test_marketing_provider_receives_aggregates_without_review_text(self):
        review='Packaging secret customer phrase'
        self.client.post('/api/reviews',json={'productId':'lavender','rating':4,'text':review},headers=self.headers)
        model=AsyncMock(return_value=None)
        with patch.object(studio,'model_draft',new=model):
            response=self.client.post('/api/admin/ai/studio',json={'task':'feedback'},headers=self.admin)
        self.assertEqual(response.status_code,200)
        context=model.call_args.args[1]
        self.assertEqual(context['aggregate_evidence']['review_count'],1)
        self.assertNotIn(review,json.dumps(context))
        self.assertNotIn(self.visitor,json.dumps(context))
    def test_log_stores_only_operational_metadata(self):
        self.client.post('/api/ai/studio/design',json={'idea':'private free text'},headers=self.headers)
        result=self.client.get('/api/admin/ai/runs',headers=self.admin).json()
        self.assertEqual(len(result['items']),1)
        self.assertEqual(set(result['items'][0]),{'id','kind','mode','created'})
        self.assertNotIn('private free text',json.dumps(result))
        self.assertNotIn(self.visitor,json.dumps(result))
    def test_out_of_catalog_model_ingredients_fall_back(self):
        valid=self.design().json()['draft'];valid['ingredients']=['fig']
        with patch.object(studio,'model_draft',new=AsyncMock(return_value=CreativeDraft(**valid))):
            result=self.design().json()
        self.assertEqual(result['mode'],'local_rules')
        self.assertEqual(result['draft']['ingredients'],['lavender'])
    def test_provider_schema_validation_and_success(self):
        draft=self.design().json()['draft']
        agent=StudioAI();agent.key='test-provider-key'
        def response(payload):return httpx.Response(200,json={'choices':[{'message':{'content':json.dumps(payload)}}]},request=httpx.Request('POST','https://example.test'))
        with patch('backend.ai_studio.httpx.AsyncClient.post',new=AsyncMock(return_value=response(draft))):
            result=asyncio.run(agent.design(DesignRequest(ingredients=['lavender']),store.catalog()))
        self.assertEqual(result['mode'],'model')
        draft['palette']=['bad','#ffffff','#000000']
        with patch('backend.ai_studio.httpx.AsyncClient.post',new=AsyncMock(return_value=response(draft))):
            invalid=asyncio.run(agent.design(DesignRequest(ingredients=['lavender']),store.catalog()))
        self.assertEqual(invalid['mode'],'local_rules')
        with patch('backend.ai_studio.httpx.AsyncClient.post',new=AsyncMock(side_effect=httpx.ConnectError('offline'))):
            failed=asyncio.run(agent.design(DesignRequest(ingredients=['lavender']),store.catalog()))
        self.assertEqual(failed['mode'],'local_rules')
    def test_request_limits(self):
        # Slow machines must not accidentally cross the real one-minute window.
        with patch('backend.main.time.time',return_value=time.time()) as clock:
            for _ in range(12):self.assertEqual(self.client.post('/api/ai/studio/match',json={},headers=self.headers).status_code,200)
            self.assertEqual(self.client.post('/api/ai/studio/match',json={},headers=self.headers).status_code,429)
            clock.return_value+=61
            self.assertEqual(self.client.post('/api/ai/studio/match',json={},headers=self.headers).status_code,200)

if __name__=='__main__':unittest.main()
