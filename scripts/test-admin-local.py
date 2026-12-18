"""Run regression suites without ever opening the configured production database."""
import os
from pathlib import Path
import sys
import unittest
root=Path(__file__).resolve().parent.parent
sys.path.insert(0,str(root))
os.environ.update(DATABASE_URL='',SOAP_ENV='',RENDER='',SOAP_DB_PATH=str(root/'.tools/admin-test-bootstrap.sqlite'),SOAP_CHAT_PROVIDER='knowledge',AI_API_KEY='')
suite=unittest.defaultTestLoader.loadTestsFromNames(sys.argv[1:] or ['backend.test_api','backend.test_ai_studio','backend.test_world','backend.test_admin_bi'])
sys.exit(0 if unittest.TextTestRunner(verbosity=2).run(suite).wasSuccessful() else 1)
