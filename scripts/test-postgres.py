"""Run the real API regressions in isolated PostgreSQL schemas; never use public."""
import os,secrets,sys,unittest
from pathlib import Path
from urllib.parse import urlsplit,urlunsplit,parse_qsl,urlencode,quote
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
import psycopg
from psycopg import sql
from backend import store
from backend.test_api import StudioApiTests
from backend.test_ai_studio import AIStudioTests

url=os.getenv('TEST_DATABASE_URL','postgresql://soaptest@127.0.0.1:55432/postgres')
parts=urlsplit(url)
if parts.hostname not in ('localhost','127.0.0.1','::1'):raise SystemExit('This test runner only accepts a local disposable PostgreSQL instance.')

class IsolatedPostgres:
    def setUp(self):
        self.schema='test_'+secrets.token_hex(10)
        with psycopg.connect(url,autocommit=True) as con:con.execute(sql.SQL('CREATE SCHEMA {}').format(sql.Identifier(self.schema)))
        self.old_database_url=store.DATABASE_URL
        query=dict(parse_qsl(parts.query));query['options']='-c search_path='+self.schema
        store.DATABASE_URL=urlunsplit(parts._replace(query=urlencode(query,quote_via=quote)))
        try:super().setUp()
        except Exception:
            self.clean_schema();raise
    def clean_schema(self):
        store.DATABASE_URL=self.old_database_url
        with psycopg.connect(url,autocommit=True) as con:con.execute(sql.SQL('DROP SCHEMA {} CASCADE').format(sql.Identifier(self.schema)))
    def tearDown(self):
        try:super().tearDown()
        finally:self.clean_schema()

class PostgresApiTests(IsolatedPostgres,StudioApiTests):pass
class PostgresAITests(IsolatedPostgres,AIStudioTests):pass

if __name__=='__main__':
    suite=unittest.TestSuite(unittest.defaultTestLoader.loadTestsFromTestCase(c) for c in (PostgresApiTests,PostgresAITests))
    result=unittest.TextTestRunner(verbosity=2).run(suite)
    raise SystemExit(not result.wasSuccessful())
