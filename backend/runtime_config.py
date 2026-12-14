"""Validate deployment configuration without contacting optional local AI."""
import os
from pathlib import Path

def production():
    return os.getenv('SOAP_ENV','').lower()=='production' or os.getenv('RENDER','').lower()=='true'

def validate_production():
    if not production():return
    if len(os.getenv('ADMIN_PASSWORD',''))<12:
        raise RuntimeError('Production requires ADMIN_PASSWORD with at least 12 characters.')
    database=os.getenv('DATABASE_URL','').strip()
    if not database.startswith(('postgres://','postgresql://')):
        raise RuntimeError('Free Render requires a persistent PostgreSQL DATABASE_URL; local SQLite is ephemeral.')
    web=os.getenv('SOAP_WEB_DIST','')
    if not web or not (Path(web)/'index.html').is_file():
        raise RuntimeError('SOAP_WEB_DIST must point to the exported website.')
    if os.getenv('SOAP_CHAT_PROVIDER','knowledge').lower()!='knowledge':
        raise RuntimeError('Free production uses SOAP_CHAT_PROVIDER=knowledge. Ollama stays local.')
