import json,os,secrets,unittest
from pathlib import Path
from unittest.mock import patch
from fastapi.testclient import TestClient
from . import store,world
from .main import app,login_attempts

class WorldTests(unittest.TestCase):
 def setUp(self):
  self.original=store.DB_PATH;store.DB_PATH=Path('backend/data')/('world-test-'+secrets.token_hex(10)+'.db');store.initialize()
  self.env=patch.dict(os.environ,{'ADMIN_PASSWORD':'test-world-password'});self.env.start();login_attempts.clear()
  self.client=TestClient(app);token=self.client.post('/api/visitor').json()['token'];self.visitor={'Authorization':'Bearer '+token}
  token=self.client.post('/api/admin/login',json={'password':'test-world-password'}).json()['token'];self.admin={'Authorization':'Bearer '+token}
 def tearDown(self):
  self.client.close();self.env.stop();store.DB_PATH.unlink(missing_ok=True);store.DB_PATH=self.original
 def payload(self,**extra):return dict(id='inquiry-'+secrets.token_hex(8),country='ID',kind='distributor',name='Test Visitor',email='test@example.com',company='Test Company',phone='',message='I would like distribution information.',consent=True,language='en',**extra)
 def test_all_twelve_countries_and_evidence_backed_links(self):
  cfg=self.client.get('/api/world').json()
  self.assertEqual({c['code'] for c in cfg['countries']},{'ID','JP','MY','US','SG','DE','KR','TR','FI','OM','ES','NL'})
  self.assertEqual(next(c for c in cfg['countries'] if c['code']=='US')['kind'],'retailer')
  for c in cfg['countries']:
   if c['kind']=='inquiry':self.assertEqual(c['url'],'')
   else:self.assertTrue(c['url'] and c['sourceUrl'] and c['verifiedOn'])
 def test_admin_only_directory_inbox_and_mutations(self):
  for headers in ({},self.visitor):
   self.assertEqual(self.client.get('/api/admin/world',headers=headers).status_code,401)
   self.assertEqual(self.client.get('/api/admin/world/requests',headers=headers).status_code,401)
   self.assertEqual(self.client.put('/api/admin/world',json={},headers=headers).status_code,401)
   self.assertEqual(self.client.patch('/api/admin/world/requests/missing',json={'status':'closed'},headers=headers).status_code,401)
  self.assertEqual(self.client.post('/api/world/requests',json=self.payload()).status_code,401)
 def test_public_submission_reaches_private_inbox_and_is_idempotent(self):
  payload=self.payload()
  for _ in range(2):self.assertEqual(self.client.post('/api/world/requests',json=payload,headers=self.visitor).status_code,200)
  inbox=self.client.get('/api/admin/world/requests',headers=self.admin).json()
  self.assertEqual(inbox['total'],1);self.assertEqual(inbox['items'][0]['countryEn'],'Indonesia');self.assertEqual(inbox['items'][0]['status'],'new')
  self.assertNotIn('test@example.com',self.client.get('/api/world').text)
  self.assertEqual(self.client.patch('/api/admin/world/requests/'+payload['id'],json={'status':'contacted'},headers=self.admin).status_code,200)
  self.assertEqual(self.client.get('/api/admin/world/requests',headers=self.admin).json()['items'][0]['status'],'contacted')
 def test_inactive_country_and_invalid_form_rejected(self):
  for key,value in [('email','invalid'),('consent',False),('name',' '),('message','short'),('kind','admin'),('message','x'*2001)]:
   data=self.payload();data[key]=value;self.assertEqual(self.client.post('/api/world/requests',json=data,headers=self.visitor).status_code,422)
  cfg=self.client.get('/api/admin/world',headers=self.admin).json();cfg['countries'][0]['active']=False
  self.assertEqual(self.client.put('/api/admin/world',json=cfg,headers=self.admin).status_code,200)
  self.assertEqual(self.client.post('/api/world/requests',json=self.payload(),headers=self.visitor).status_code,400)
 def test_edit_persists_and_old_configuration_saves_do_not_erase_world_data(self):
  cfg=self.client.get('/api/admin/world',headers=self.admin).json();cfg['countries'][0]['noteEn']='Ask our team';cfg['contact']['email']='team@example.com'
  self.assertEqual(self.client.put('/api/admin/world',json=cfg,headers=self.admin).status_code,200)
  normal=self.client.get('/api/config').json();self.assertEqual(self.client.put('/api/admin/config',json=normal,headers=self.admin).status_code,200)
  store.initialize()
  data=self.client.get('/api/world').json();self.assertEqual(data['contact']['email'],'team@example.com');self.assertEqual(data['countries'][0]['noteEn'],'Ask our team')
 def test_unverified_and_unsafe_partner_links_rejected(self):
  original=self.client.get('/api/admin/world',headers=self.admin).json()
  for override in [dict(kind='distributor',url='https://example.com'),dict(kind='retailer',url='javascript:alert(1)',partner='Shop',sourceUrl='https://example.com',verifiedOn='2026-12-15'),dict(lat=100),dict(code='bad'),dict(kind='retailer',url='https://example.com',partner='Shop',sourceUrl='https://example.com',verifiedOn='bad-date')]:
   cfg=json.loads(json.dumps(original));cfg['countries'][0].update(override)
   self.assertEqual(self.client.put('/api/admin/world',json=cfg,headers=self.admin).status_code,422)
  cfg=json.loads(json.dumps(original));cfg['countries'][0]['code']=cfg['countries'][1]['code']
  self.assertEqual(self.client.put('/api/admin/world',json=cfg,headers=self.admin).status_code,422)
 def test_rate_limit_and_request_ownership(self):
  data=self.payload();self.client.post('/api/world/requests',json=data,headers=self.visitor)
  another={'Authorization':'Bearer '+self.client.post('/api/visitor').json()['token']}
  self.assertEqual(self.client.post('/api/world/requests',json=data,headers=another).status_code,409)
  for _ in range(4):self.assertEqual(self.client.post('/api/world/requests',json=self.payload(),headers=self.visitor).status_code,200)
  self.assertEqual(self.client.post('/api/world/requests',json=self.payload(),headers=self.visitor).status_code,429)

 def test_netherlands_is_inquiry_only_and_localized(self):
  country=next(c for c in self.client.get('/api/world').json()['countries'] if c['code']=='NL')
  self.assertEqual((country['ar'],country['en']),('هولندا','Netherlands'))
  self.assertEqual(country['kind'],'inquiry');self.assertTrue(country['active'])
  self.assertEqual((country['lat'],country['lon']),(52,5))
  self.assertEqual(set(country['names']),{'ar','en','nl','de','zh','ko','es','id','ms','tr','ja','fi'})
  for key in ('partner','url','sourceUrl','verifiedOn'):self.assertEqual(country[key],'')
 def test_netherlands_both_inquiries_all_languages_and_private_inbox(self):
  for language in ('ar','en','nl','de','zh','ko','es','id','ms','tr','ja','fi'):
   token=self.client.post('/api/visitor').json()['token'];headers={'Authorization':'Bearer '+token}
   for kind in ('availability','distributor'):
    data=self.payload();data.update(country='NL',language=language,kind=kind)
    with self.subTest(language=language,kind=kind):self.assertEqual(self.client.post('/api/world/requests',json=data,headers=headers).status_code,200)
  items=self.client.get('/api/admin/world/requests',headers=self.admin).json()['items']
  self.assertEqual(len(items),24);self.assertEqual({(i['language'],i['kind']) for i in items},{(l,k) for l in ('ar','en','nl','de','zh','ko','es','id','ms','tr','ja','fi') for k in ('availability','distributor')})
  for item in items:self.assertEqual((item['country'],item['countryAr'],item['countryEn']),('NL','هولندا','Netherlands'))
  self.assertNotIn('test@example.com',self.client.get('/api/world').text)
 def test_existing_directory_migration_preserves_edits_and_requests(self):
  self.client.post('/api/world/requests',json=self.payload(),headers=self.visitor)
  old=self.client.get('/api/admin/world',headers=self.admin).json()
  old['countries']=[c for c in old['countries'] if c['code']!='NL']
  old['countries'][0]['noteEn']='Keep this admin note';old['countries'][0]['active']=False
  old['contact']['email']='keep@example.com'
  with store.db() as con:
   con.execute('UPDATE world_directory SET value=? WHERE id=1',(json.dumps(old),))
   con.execute('DELETE FROM world_migrations')
  store.initialize();store.initialize()
  updated=self.client.get('/api/admin/world',headers=self.admin).json()
  self.assertEqual([c for c in updated['countries'] if c['code']!='NL'],old['countries'])
  self.assertEqual(updated['contact'],old['contact'])
  self.assertEqual(sum(c['code']=='NL' for c in updated['countries']),1)
  self.assertEqual(self.client.get('/api/admin/world/requests',headers=self.admin).json()['total'],1)
 def test_migration_preserves_existing_netherlands_and_later_admin_choices(self):
  cfg=self.client.get('/api/admin/world',headers=self.admin).json()
  nl=next(c for c in cfg['countries'] if c['code']=='NL');nl['active']=False;nl['noteEn']='Keep customized Netherlands'
  self.assertEqual(self.client.put('/api/admin/world',json=cfg,headers=self.admin).status_code,200)
  with store.db() as con:con.execute('DELETE FROM world_migrations')
  world.initialize()
  saved=self.client.get('/api/admin/world',headers=self.admin).json();self.assertEqual(next(c for c in saved['countries'] if c['code']=='NL'),nl)
  saved['countries']=[c for c in saved['countries'] if c['code']!='NL']
  self.assertEqual(self.client.put('/api/admin/world',json=saved,headers=self.admin).status_code,200)
  store.initialize()
  self.assertFalse(any(c['code']=='NL' for c in self.client.get('/api/admin/world',headers=self.admin).json()['countries']))

if __name__=='__main__':unittest.main()
