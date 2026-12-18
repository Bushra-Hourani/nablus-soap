"""Dedicated empty PostgreSQL QA cluster only. Never reads .env or Neon URLs."""
import json
import os
from pathlib import Path
import sys
root=Path(__file__).resolve().parent.parent
sys.path.insert(0,str(root))
os.environ.update(DATABASE_URL='postgresql://nablus_qa@127.0.0.1:55439/postgres',SOAP_ENV='',RENDER='',SOAP_CHAT_PROVIDER='knowledge',ADMIN_PASSWORD='isolated-postgres-company-test',AI_API_KEY='')
from fastapi.testclient import TestClient
from backend import main,store
client=TestClient(main.app)
token=client.post('/api/admin/login',json={'password':os.environ['ADMIN_PASSWORD'],'remember':True})
assert token.status_code==200,token.text
cfg=client.get('/api/admin/overview').json()
cfg['settings']['contentTranslations']={'nl':{'title':'PostgreSQL preview','body':'Persisted company content'}}
cfg['products'][0]['translations']={'ja':{'name':'QA product','description':'QA description'}}
assert client.put('/api/admin/config',json=cfg).status_code==200
directory=client.get('/api/admin/world').json()
assert 'NL' in [c['code'] for c in directory['countries']]
assert client.put('/api/admin/world',json=directory).status_code==200
store.initialize()
public=client.get('/api/config').json()
assert public['settings']['contentTranslations']['nl']['title']=='PostgreSQL preview'
assert public['products'][0]['translations']['ja']['name']=='QA product'
for path in ['/api/admin/analytics','/api/admin/reward-transactions','/api/admin/world/requests']:
    response=client.get(path);assert response.status_code==200,(path,response.text)
assert client.post('/api/admin/logout',json={}).status_code==200
assert client.get('/api/admin/analytics').status_code==401
print('PASS: PostgreSQL content/product/country persistence, additive initialization, reporting, cookie sessions and logout. Isolated loopback cluster only.')
