"""Exercise the actual production export/API on disposable local PostgreSQL."""
import hashlib,json,os,secrets,subprocess,sys,time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.parse import urlsplit,urlunsplit,parse_qsl,urlencode,quote
import httpx,psycopg
from psycopg import sql
ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT))
from backend import deploy_db

def main():
    url=os.getenv('TEST_DATABASE_URL','postgresql://soaptest@127.0.0.1:55432/postgres')
    parts=urlsplit(url)
    if parts.hostname not in ('127.0.0.1','localhost','::1'):raise SystemExit('Production checks require a disposable local PostgreSQL instance.')
    schema='production_'+secrets.token_hex(8);server=None;checks=[]
    def passed(name):checks.append(name);print('PASS',name,flush=True)
    with psycopg.connect(url,autocommit=True) as con:con.execute(sql.SQL('CREATE SCHEMA {}').format(sql.Identifier(schema)))
    query=dict(parse_qsl(parts.query));query['options']='-c search_path='+schema
    isolated=urlunsplit(parts._replace(query=urlencode(query,quote_via=quote)))
    try:
        # Test a real copy of existing data, without changing the source database.
        source=ROOT/'backend/data/studio.db'
        if source.exists():
            saved=deploy_db.backup(source,ROOT/'.tools/deployment-backups')
            counts=deploy_db.migrate(saved,isolated)
            with psycopg.connect(isolated) as con:
                for table,count in counts.items():
                    if table=='reward_ledger':continue  # Old DBs receive a one-time opening balance.
                    assert con.execute(sql.SQL('SELECT count(*) FROM {}').format(sql.Identifier(table))).fetchone()[0]==count
                con.execute('INSERT INTO audit(action,created) VALUES(%s,%s)',('Migration verification',time.time()))
            try:deploy_db.migrate(saved,isolated)
            except ValueError:pass
            else:raise AssertionError('Import must refuse a populated target.')
            passed('Private SQLite backup imports to PostgreSQL; counts survive and repeat imports are refused')
        secret=secrets.token_urlsafe(24)
        env={**os.environ,'SOAP_ENV':'production','SOAP_CHAT_PROVIDER':'knowledge','SOAP_WEB_DIST':str(ROOT/'dist'),'DATABASE_URL':isolated,'ADMIN_PASSWORD':secret,'AI_API_KEY':'','ALLOWED_ORIGINS':''}
        logs=ROOT/'artifacts';logs.mkdir(exist_ok=True)
        with (logs/'production-server.log').open('w',encoding='utf-8') as log:
            server=subprocess.Popen([sys.executable,'-m','uvicorn','backend.main:app','--host','127.0.0.1','--port','8090','--no-server-header'],cwd=ROOT,env=env,stdout=log,stderr=log,creationflags=subprocess.CREATE_NO_WINDOW if os.name=='nt' else 0)
            with httpx.Client(base_url='http://127.0.0.1:8090',timeout=15,trust_env=False) as client:
                for _ in range(100):
                    try:
                        if client.get('/api/health').status_code==200:break
                    except httpx.HTTPError:pass
                    if server.poll() is not None:raise AssertionError('Production startup failed; inspect the private production test log.')
                    time.sleep(.2)
                health=client.get('/api/health');assert health.status_code==200 and health.json()['database']=='postgresql'
                page=client.get('/');assert page.status_code==200 and 'text/html' in page.headers['content-type']
                assert client.get('/api/not-a-route').status_code==404
                assert client.get('/api/admin/overview').status_code==401
                passed('Production starts with PostgreSQL, serves homepage and preserves protected API routes')
                files=[p for p in (ROOT/'dist').rglob('*') if p.is_file()]
                def asset(path):
                    target='/'+path.relative_to(ROOT/'dist').as_posix()
                    response=client.get(target,headers={'Range':'bytes=0-1023'} if path.suffix=='.mp4' else {})
                    assert response.status_code==(206 if path.suffix=='.mp4' else 200),(target,response.status_code)
                    if path.suffix=='.mp4':
                        assert response.headers['content-type'].startswith('video/mp4')
                        assert response.headers['content-range']==f'bytes 0-1023/{path.stat().st_size}'
                        assert response.content==path.read_bytes()[:1024]
                    if path.suffix=='.vtt':assert response.headers['content-type'].startswith('text/vtt') and response.text.startswith('WEBVTT')
                    return target
                with ThreadPoolExecutor(max_workers=6) as pool:list(pool.map(asset,files))
                passed(f'All {len(files)} exported files load; MP4 byte ranges and WebVTT MIME types are correct')
                original=ROOT/'assets/intro/nablus-story-original.mp4'
                expected='9d7cae32c64493a034362d551917cea0d0e5e81f6f124cde291b462fb4e346ec'
                assert hashlib.sha256(original.read_bytes()).hexdigest().lower()==expected
                exported=next((ROOT/'dist/assets/assets/intro').glob('nablus-story-original.*.mp4'))
                assert hashlib.sha256(exported.read_bytes()).hexdigest().lower()==expected
                passed('Original film is byte-for-byte intact in the production export, including its original audio')
                status=client.get('/api/ai/assistant/status').json()
                assert status['provider']=='knowledge' and status['provider_configured'] and status['generation'] is False
                visitor=client.post('/api/visitor').json();headers={'Authorization':'Bearer '+visitor['token']}
                started=time.monotonic()
                reply=client.post('/api/ai/assistant',headers=headers,json={'message':'كيف بكسب نقاط؟ وهل نقاط الصنعة نفس نقاط المكافآت؟','language':'ar','generate':False,'client_version':2}).json()
                elapsed=time.monotonic()-started
                assert reply['mode']=='retrieval_only' and reply['needs_generation'] is False
                assert {'reward-rules','craft-vs-rewards'}<={p['id'] for p in reply['sources']}
                assert elapsed<3
                passed('Real HTTP chat answers the compound points question from both relevant sources without an LLM')
                login=client.post('/api/admin/login',json={'password':secret});assert login.status_code==200
                admin={'Authorization':'Bearer '+login.json()['token']}
                assert client.get('/api/admin/overview',headers=admin).status_code==200
                result=client.post('/api/ai/studio/design',headers=headers,json={'ingredients':['lavender'],'mood':'heritage'}).json()
                assert result['mode']=='local_rules' and not result['provider_connected']
                passed('Admin dashboard and gift design work in the production configuration without a paid provider')
                browser=subprocess.run(['node','scripts/browser-production-check.cjs'],cwd=ROOT,env={**env,'PRODUCTION_TEST_URL':'http://127.0.0.1:8090'},timeout=180)
                assert browser.returncode==0,'Production browser checks failed'
            (logs/'production-check.json').write_text(json.dumps({'checks':checks,'chat_seconds':round(elapsed,3),'database':'PostgreSQL','assistant':'knowledge','docker_image_tested':False},indent=2),encoding='utf-8')
    finally:
        if server:
            server.terminate()
            try:server.wait(timeout=10)
            except subprocess.TimeoutExpired:server.kill();server.wait()
        with psycopg.connect(url,autocommit=True) as con:con.execute(sql.SQL('DROP SCHEMA {} CASCADE').format(sql.Identifier(schema)))

if __name__=='__main__':main()
