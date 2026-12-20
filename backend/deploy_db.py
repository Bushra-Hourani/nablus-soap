"""Private, explicit SQLite backup/import. No credentials or customer data are printed."""
import argparse
import json
import os
import secrets
import sqlite3
from datetime import datetime,timezone
from pathlib import Path
from . import store

TABLES=('config','visitors','designs','reviews','events','sessions','ai_runs','reward_ledger','audit','world_directory','distribution_requests','world_migrations','orders')

def backup(source,directory):
    source=Path(source).resolve()
    if not source.is_file():raise ValueError('Source SQLite database does not exist.')
    directory=Path(directory).resolve();directory.mkdir(parents=True,exist_ok=True)
    destination=directory/f'studio-{datetime.now(timezone.utc):%Y%m%dT%H%M%SZ}-{secrets.token_hex(3)}.sqlite3'
    with sqlite3.connect(source.as_uri()+'?mode=ro',uri=True) as original,sqlite3.connect(destination) as copy:
        original.backup(copy)
        if copy.execute('PRAGMA integrity_check').fetchone()[0]!='ok':raise ValueError('SQLite backup integrity check failed.')
    return destination

def migrate(source,url):
    if not url.startswith(('postgres://','postgresql://')):raise ValueError('Set the private PostgreSQL DATABASE_URL environment variable.')
    source=Path(source).resolve()
    if not source.is_file():raise ValueError('Source SQLite database does not exist.')
    from .postgres import Connection
    with sqlite3.connect(source.as_uri()+'?mode=ro',uri=True) as original:
        tables={r[0] for r in original.execute("SELECT name FROM sqlite_master WHERE type='table'")}
        if not {'config','visitors','designs'}<=tables:raise ValueError('Source is not a recognized studio database.')
        rows={table:original.execute(f'SELECT * FROM {table}').fetchall() for table in TABLES if table in tables}
        columns={table:[r[1] for r in original.execute(f'PRAGMA table_info({table})')] for table in rows}
    previous=store.DATABASE_URL
    try:
        store.DATABASE_URL=url;store.initialize()
        target=Connection(url)
        try:
            target.execute('BEGIN IMMEDIATE')
            for table in TABLES[1:]:
                if table in ('world_directory','world_migrations'):continue  # Seeded directory and migration markers.
                if target.execute(f'SELECT count(*) FROM {table}').fetchone()[0]:raise ValueError('Target contains application data; import refused. Use an empty database.')
            seed=json.loads((Path(__file__).parent/'seed.json').read_text(encoding='utf-8-sig'))
            if json.loads(target.execute('SELECT value FROM config WHERE id=1').fetchone()[0])!=seed:raise ValueError('Target has customized settings; import refused.')
            from .world import DEFAULTS
            if json.loads(target.execute('SELECT value FROM world_directory WHERE id=1').fetchone()[0])!=DEFAULTS:raise ValueError('Target has a customized world directory; import refused.')
            target.execute('DELETE FROM config')
            if 'world_directory' in rows:target.execute('DELETE FROM world_directory')
            target.execute('DELETE FROM world_migrations')  # Import markers, or migrate a genuinely old directory afterward.
            for table,items in rows.items():
                # Both table and column identifiers are checked against the deployed schema.
                expected={r['column_name'] for r in target.execute('SELECT column_name FROM information_schema.columns WHERE table_schema=current_schema() AND table_name=?',(table,))}
                if not set(columns[table])<=expected:raise ValueError('Source schema is newer than this application.')
                names=','.join('"'+c+'"' for c in columns[table]);placeholders=','.join('?' for _ in columns[table])
                for row in items:target.execute(f'INSERT INTO {table} ({names}) VALUES ({placeholders})',row)
                if target.execute(f'SELECT count(*) FROM {table}').fetchone()[0]!=len(items):raise ValueError('Imported row count mismatch.')
            target.execute("SELECT setval(pg_get_serial_sequence('audit','id'), coalesce((SELECT max(id) FROM audit),1), EXISTS(SELECT 1 FROM audit))")
            target.commit()
        except Exception:
            target.rollback();raise
        finally:target.close()
        store.initialize()  # Adds a one-time opening ledger for genuinely old databases.
        return {table:len(items) for table,items in rows.items()}
    finally:store.DATABASE_URL=previous

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--source',default='backend/data/studio.db')
    parser.add_argument('--backup-dir',default='.tools/deployment-backups')
    parser.add_argument('--import-postgres',action='store_true',help='Import the backup into an empty DATABASE_URL target.')
    args=parser.parse_args()
    try:
        saved=backup(args.source,args.backup_dir)
        print('Verified private SQLite backup created:',saved.name)
        if args.import_postgres:print('Imported row counts:',json.dumps(migrate(saved,os.getenv('DATABASE_URL',''))))
    except Exception as error:
        # Driver exceptions can contain connection details. Never print them.
        print(str(error) if isinstance(error,ValueError) else 'Database operation failed. Check private connection settings and database access.')
        raise SystemExit(1)

if __name__=='__main__':main()
