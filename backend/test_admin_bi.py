import json
import os
import secrets
import time
import unittest
from pathlib import Path
from unittest.mock import patch
from fastapi.testclient import TestClient
from . import main,store

class AdminBusinessTests(unittest.TestCase):
    def setUp(self):
        self.old_path=store.DB_PATH;self.old_url=store.DATABASE_URL
        store.DATABASE_URL='';store.DB_PATH=Path(__file__).resolve().parent.parent/'.tools'/('admin-'+secrets.token_hex(6)+'.sqlite');store.initialize()
        self.env=patch.dict(os.environ,{'ADMIN_PASSWORD':'isolated-company-test-secret'});self.env.start();main.login_attempts.clear()
        self.client=TestClient(main.app)
    def tearDown(self):
        self.client.close();self.env.stop();store.DB_PATH=self.old_path;store.DATABASE_URL=self.old_url
    def sign_in(self,remember=True):
        return self.client.post('/api/admin/login',json={'password':'isolated-company-test-secret','remember':remember})
    def test_cookie_expiry_revocation_and_csrf(self):
        response=self.sign_in(True);self.assertEqual(response.status_code,200)
        raw=response.json()['token'];cookie=response.headers['set-cookie'].lower()
        self.assertIn('httponly',cookie);self.assertIn('max-age=86400',cookie);self.assertIn('samesite=lax',cookie)
        with store.db() as con:
            row=con.execute('SELECT token,expires FROM sessions').fetchone()
            self.assertNotEqual(row['token'],raw);self.assertLessEqual(row['expires']-time.time(),86400)
        self.assertEqual(self.client.get('/api/admin/session').status_code,200)
        self.assertEqual(self.client.post('/api/admin/logout',headers={'Origin':'https://untrusted.example'},json={}).status_code,403)
        self.assertEqual(self.client.post('/api/admin/logout',json={}).status_code,200)
        self.assertEqual(self.client.get('/api/admin/session').status_code,401)
        self.sign_in(True)
        with store.db() as con:con.execute('UPDATE sessions SET expires=?',(time.time()-1,))
        self.assertEqual(self.client.get('/api/admin/session').status_code,401)
    def test_all_company_routes_require_server_authorization(self):
        for route in main.app.routes:
            if not getattr(route,'path','').startswith('/api/admin/') or route.path=='/api/admin/login':continue
            method=next(iter(route.methods-{'HEAD','OPTIONS'}))
            path=route.path.replace('{review_id}','missing').replace('{request_id}','missing')
            response=self.client.request(method,path,json={} if method!='GET' else None)
            self.assertEqual(response.status_code,401,(method,path,response.text))
    def test_rate_limit_password_never_disclosed(self):
        for _ in range(8):self.assertEqual(self.client.post('/api/admin/login',json={'password':'wrong'}).status_code,401)
        self.assertEqual(self.sign_in().status_code,429)
        with patch.dict(os.environ,{'ADMIN_PASSWORD':''}):
            main.login_attempts.clear();response=self.sign_in()
            self.assertEqual(response.status_code,503);self.assertNotIn('ADMIN_PASSWORD',response.text)
    def event(self,visitor,id,kind,game=None,offset=0):
        now=time.time()+offset;value={'id':id,'type':kind,'createdAt':main.iso(),'campaign':'factory'}
        if game:value['gameId']=game
        with store.db() as con:con.execute('INSERT INTO events VALUES(?,?,?,?)',(id,visitor,json.dumps(value),now))
    def test_linked_funnels_and_consent(self):
        with store.db() as con:
            for token,consent in [('a',1),('b',1),('private',0)]:con.execute('INSERT INTO visitors(token,consent) VALUES(?,?)',(token,consent))
        self.event('a','scan','qr_scanned',offset=-30)
        self.event('a','start','game_started','craft-one',-20)
        self.event('a','finish','game_completed','craft-one',-10)
        self.event('a','finish-duplicate','game_completed','craft-one',-9)
        self.event('b','unlinked','game_completed','craft-one',-8)
        self.event('private','private-event','game_started','craft-secret',-7)
        self.sign_in();r=self.client.get('/api/admin/analytics').json()
        self.assertEqual(r['kpis']['completed'],3);self.assertEqual(r['cohort']['completed'],1)
        self.assertEqual(r['cohort']['starts'],1);self.assertEqual(r['cohort']['completionRate'],100)
        self.assertEqual(r['campaigns'][0]['linkedStarts'],1)
        self.assertEqual(r['uniqueAccounts'],2);self.assertNotIn('private',json.dumps(r))
        export=self.client.get('/api/admin/events?limit=2').json()
        self.assertEqual(export['total'],5);self.assertEqual(len(export['items']),2)
        self.assertNotIn('private',json.dumps(export));self.assertNotIn('_visitor',json.dumps(export))
        self.assertEqual(self.client.get('/api/admin/analytics?start=bad&end=bad').status_code,400)
    def test_config_survives_restart_without_changing_balances(self):
        self.sign_in();cfg=self.client.get('/api/admin/overview').json()
        cfg['settings']['contentTranslations']={'nl':{'title':'Een verhaal uit Nablus'}}
        cfg['settings']['publicSiteUrl']='https://nablus-soap.onrender.com'
        cfg['products'][0]['translations']={'fi':{'name':'Testisaippua','description':'Kuvaus'}}
        cfg['products'][0]['imageKind']='official';cfg['settings']['pointsPerDesign']=75
        with store.db() as con:con.execute('INSERT INTO visitors(token,points) VALUES(?,?)',('existing',93))
        self.assertEqual(self.client.put('/api/admin/config',json=cfg).status_code,200)
        store.initialize();public=self.client.get('/api/config').json()
        self.assertEqual(public['settings']['contentTranslations']['nl']['title'],'Een verhaal uit Nablus')
        self.assertEqual(public['products'][0]['translations']['fi']['name'],'Testisaippua')
        self.assertEqual(store.visitor_state('existing')['points'],93)
        cfg['products'][0]['imageUrl']='javascript:alert(1)'
        self.assertEqual(self.client.put('/api/admin/config',json=cfg).status_code,422)
        cfg['products'][0]['imageUrl']='https://127.0.0.1/private-image.png'
        self.assertEqual(self.client.put('/api/admin/config',json=cfg).status_code,422)
    def test_free_business_fallback_uses_recorded_evidence(self):
        self.sign_in()
        for language in ('ar','en','nl','de','zh','ko','es','id','ms','tr','ja','fi'):
            r=self.client.post('/api/admin/intelligence',json={'language':language,'question':'Explain performance','days':30})
            self.assertEqual(r.status_code,200);body=r.json()
            self.assertFalse(body['modelUsed']);self.assertTrue(body['insufficient']);self.assertEqual(body['evidence']['kpis']['scans'],0)
    def test_market_interest_requires_consent_and_a_real_market(self):
        visitor=self.client.post('/api/visitor').json()['token'];headers={'Authorization':'Bearer '+visitor}
        event={'id':'market-qa','type':'market_viewed','country':'NL'}
        self.assertEqual(self.client.post('/api/events',json=event,headers=headers).status_code,403)
        self.client.post('/api/consent',json={'consent':True},headers=headers)
        self.assertEqual(self.client.post('/api/events',json={**event,'country':'ZZ'},headers=headers).status_code,400)
        self.assertEqual(self.client.post('/api/events',json=event,headers=headers).status_code,200)
        self.sign_in();report=self.client.get('/api/admin/analytics').json()
        self.assertEqual(report['markets'],[{'code':'NL','views':1,'inquiries':0}])
    def test_paging_and_safe_public_campaign_settings(self):
        self.sign_in();cfg=self.client.get('/api/admin/overview').json()
        cfg['settings']['publicSiteUrl']='http://localhost:8081'
        self.assertEqual(self.client.put('/api/admin/config',json=cfg).status_code,422)
        for path in ('/api/admin/reward-transactions?limit=501','/api/admin/world/requests?limit=501','/api/admin/world/requests?offset=-1'):
            self.assertIn(self.client.get(path).status_code,(400,422))
