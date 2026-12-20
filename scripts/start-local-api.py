"""Local development API. Always SQLite; never uses a production DATABASE_URL."""
import os
import secrets
import sqlite3
import sys
from pathlib import Path

from dotenv import dotenv_values

root = Path(sys.argv[1]).resolve()
port = int(sys.argv[2])
seed = Path(sys.argv[3]).resolve() if len(sys.argv) > 3 and sys.argv[3] else None
if not (root / 'backend' / 'main.py').is_file() or not 1024 <= port <= 65535:
    raise RuntimeError('Invalid local API project or port.')
os.chdir(root)
sys.path.insert(0, str(root))
private_env = root / 'backend' / '.env'
config = dotenv_values(private_env) if private_env.exists() else {}
password = config.get('ADMIN_PASSWORD') or ''
if len(password) < 12:
    password = secrets.token_hex(16)
    with private_env.open('a', encoding='utf-8') as output:
        output.write('\nADMIN_PASSWORD=' + password + '\n')

existing = root / 'backend' / 'data' / 'studio.db'
database = existing if existing.is_file() else root / '.tools' / 'local-studio.sqlite'
assert database.resolve().is_relative_to(root)
database.parent.mkdir(parents=True, exist_ok=True)
if not database.exists() and seed and seed.is_file():
    with sqlite3.connect(seed.as_uri() + '?mode=ro', uri=True) as original, sqlite3.connect(database) as destination:
        original.backup(destination)
        if destination.execute('PRAGMA integrity_check').fetchone()[0] != 'ok':
            raise RuntimeError('Local database copy failed verification.')

provider = config.get('SOAP_CHAT_PROVIDER', 'knowledge')
if provider not in ('knowledge', 'ollama'):
    provider = 'knowledge'
os.environ.update(
    DATABASE_URL='', SOAP_DB_PATH=str(database), SOAP_ENV='', RENDER='',
    SOAP_WEB_DIST='', ADMIN_PASSWORD=password, AI_API_KEY='',
    SOAP_CHAT_PROVIDER=provider,
    OLLAMA_BASE_URL=config.get('OLLAMA_BASE_URL') or 'http://127.0.0.1:11434',
    OLLAMA_MODEL=config.get('OLLAMA_MODEL') or 'qwen3:4b-instruct',
    ALLOWED_ORIGINS=','.join(f'http://{host}:{web_port}' for host in ('localhost', '127.0.0.1') for web_port in range(8081, 8091)),
)
import uvicorn
uvicorn.run('backend.main:app', host='127.0.0.1', port=port)
