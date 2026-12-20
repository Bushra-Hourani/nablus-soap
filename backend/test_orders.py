import os,secrets,unittest
from pathlib import Path
from unittest.mock import patch
from fastapi.testclient import TestClient
from . import store
from .main import app,login_attempts

class OrderTests(unittest.TestCase):
 def setUp(self):
  self.original=store.DB_PATH;store.DB_PATH=Path('backend/data')/('orders-test-'+secrets.token_hex(10)+'.db');store.initialize()
  self.env=patch.dict(os.environ,{'ADMIN_PASSWORD':'test-orders-password'});self.env.start();login_attempts.clear()
  self.client=TestClient(app);token=self.client.post('/api/visitor').json()['token'];self.visitor={'Authorization':'Bearer '+token}
  token=self.client.post('/api/admin/login',json={'password':'test-orders-password'}).json()['token'];self.admin={'Authorization':'Bearer '+token}
  self.product=store.catalog()[0]['id']
 def tearDown(self):
  self.client.close();self.env.stop();store.DB_PATH.unlink(missing_ok=True);store.DB_PATH=self.original
 def payload(self,**extra):return dict(id='order-'+secrets.token_hex(8),items=[{'productId':self.product,'quantity':2}],name='Test Customer',phone='+970 59 123 4567',city='Nablus',address='Old City',notes='',consent=True,language='en')|extra
 def test_admin_only_inbox_and_visitor_only_submission(self):
  for headers in ({},self.visitor):
   self.assertEqual(self.client.get('/api/admin/orders',headers=headers).status_code,401)
   self.assertEqual(self.client.patch('/api/admin/orders/missing',json={'status':'confirmed'},headers=headers).status_code,401)
  self.assertEqual(self.client.post('/api/orders',json=self.payload()).status_code,401)
 def test_order_reaches_inbox_with_names_and_is_idempotent(self):
  data=self.payload()
  for _ in range(2):self.assertEqual(self.client.post('/api/orders',json=data,headers=self.visitor).status_code,200)
  inbox=self.client.get('/api/admin/orders',headers=self.admin).json()
  self.assertEqual(inbox['total'],1);self.assertEqual(inbox['new'],1)
  item=inbox['items'][0];self.assertEqual(item['status'],'new');self.assertEqual(item['items'][0]['quantity'],2);self.assertTrue(item['items'][0]['en'])
  self.assertEqual(self.client.patch('/api/admin/orders/'+data['id'],json={'status':'confirmed'},headers=self.admin).status_code,200)
  inbox=self.client.get('/api/admin/orders?status=confirmed',headers=self.admin).json();self.assertEqual(inbox['total'],1);self.assertEqual(inbox['new'],0)
  self.assertEqual(self.client.patch('/api/admin/orders/'+data['id'],json={'status':'shipped-to-mars'},headers=self.admin).status_code,422)
  self.assertEqual(self.client.patch('/api/admin/orders/missing',json={'status':'confirmed'},headers=self.admin).status_code,404)
 def test_invalid_orders_rejected(self):
  for key,value in [('consent',False),('name',' '),('phone','abc'),('city',''),('items',[]),('items',[{'productId':self.product,'quantity':0}]),('items',[{'productId':self.product,'quantity':51}]),('items',[{'productId':self.product,'quantity':1}]*2),('notes','x'*1001)]:
   self.assertEqual(self.client.post('/api/orders',json=self.payload(**{key:value}),headers=self.visitor).status_code,422,key)
  self.assertEqual(self.client.post('/api/orders',json=self.payload(items=[{'productId':'not-a-soap','quantity':1}]),headers=self.visitor).status_code,400)
 def test_rate_limit_and_reference_ownership(self):
  data=self.payload();self.client.post('/api/orders',json=data,headers=self.visitor)
  another={'Authorization':'Bearer '+self.client.post('/api/visitor').json()['token']}
  self.assertEqual(self.client.post('/api/orders',json=data,headers=another).status_code,409)
  for _ in range(4):self.assertEqual(self.client.post('/api/orders',json=self.payload(),headers=self.visitor).status_code,200)
  self.assertEqual(self.client.post('/api/orders',json=self.payload(),headers=self.visitor).status_code,429)

if __name__=='__main__':unittest.main()
