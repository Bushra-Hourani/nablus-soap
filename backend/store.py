from __future__ import annotations
import json
import os
import secrets
import sqlite3
import time
from contextlib import contextmanager
from pathlib import Path

EXPERIENCE_DEFAULTS = json.loads((Path(__file__).parent / 'experience_defaults.json').read_text(encoding='utf-8'))

DB_PATH = Path(os.getenv('SOAP_DB_PATH', str(Path(__file__).parent / 'data' / 'studio.db')))
DATABASE_URL = os.getenv('DATABASE_URL','').strip()

def database_kind():return 'postgresql' if DATABASE_URL else 'sqlite'

@contextmanager
def db():
    if DATABASE_URL:
        from .postgres import Connection
        connection=Connection(DATABASE_URL)
    else:
        DB_PATH.parent.mkdir(parents=True, exist_ok=True)
        connection = sqlite3.connect(DB_PATH, timeout=15)
        connection.row_factory = sqlite3.Row
    try:
        yield connection
        connection.commit()
    except Exception:
        connection.rollback()
        raise
    finally:
        connection.close()

def initialize():
    with db() as con:
        if DATABASE_URL:con.execute('BEGIN IMMEDIATE')
        else:con.execute('PRAGMA journal_mode=WAL')
        con.executescript('''
        CREATE TABLE IF NOT EXISTS config (id INTEGER PRIMARY KEY, value TEXT NOT NULL);
        CREATE TABLE IF NOT EXISTS visitors (token TEXT PRIMARY KEY, consent INTEGER DEFAULT 0, points INTEGER DEFAULT 0, redeemed INTEGER DEFAULT 0);
        CREATE TABLE IF NOT EXISTS designs (id TEXT PRIMARY KEY, visitor TEXT NOT NULL, value TEXT NOT NULL, created REAL NOT NULL);
        CREATE TABLE IF NOT EXISTS reviews (id TEXT PRIMARY KEY, visitor TEXT NOT NULL, product TEXT NOT NULL, value TEXT NOT NULL, reviewed INTEGER DEFAULT 0, created REAL NOT NULL, UNIQUE(visitor, product));
        CREATE TABLE IF NOT EXISTS events (id TEXT PRIMARY KEY, visitor TEXT NOT NULL, value TEXT NOT NULL, created REAL NOT NULL);
        CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, expires REAL NOT NULL);
        CREATE TABLE IF NOT EXISTS ai_runs (id TEXT PRIMARY KEY, kind TEXT NOT NULL, mode TEXT NOT NULL, created REAL NOT NULL);
        CREATE TABLE IF NOT EXISTS reward_ledger (id TEXT PRIMARY KEY, visitor TEXT NOT NULL, source TEXT NOT NULL, reference TEXT NOT NULL, delta INTEGER NOT NULL, created REAL NOT NULL, UNIQUE(visitor,source,reference));
        CREATE TABLE IF NOT EXISTS audit (id INTEGER PRIMARY KEY, action TEXT NOT NULL, created REAL NOT NULL);
        CREATE INDEX IF NOT EXISTS events_report_date ON events(created);
        CREATE INDEX IF NOT EXISTS designs_report_date ON designs(created);
        CREATE INDEX IF NOT EXISTS reviews_report_date ON reviews(created);
        CREATE INDEX IF NOT EXISTS rewards_report_date ON reward_ledger(created);
        ''')
        seed = json.loads((Path(__file__).parent / 'seed.json').read_text(encoding='utf-8-sig'))
        con.execute('INSERT OR IGNORE INTO config VALUES (1, ?)', (json.dumps(seed, ensure_ascii=False),))
        # Carry existing balances forward once, without inventing historical earnings or spend.
        for row in con.execute('SELECT token,points FROM visitors v WHERE NOT EXISTS (SELECT 1 FROM reward_ledger r WHERE r.visitor=v.token)').fetchall():
            con.execute('INSERT OR IGNORE INTO reward_ledger VALUES(?,?,?,?,?,?)',(secrets.token_hex(12),row['token'],'opening_balance','v1',row['points'],time.time()))
    from .world import initialize as initialize_world
    initialize_world()
    from .orders import initialize as initialize_orders
    initialize_orders()

def config():
    with db() as con:
        value = json.loads(con.execute('SELECT value FROM config WHERE id=1').fetchone()['value'])
        value['settings'] = {**EXPERIENCE_DEFAULTS, **value['settings']}
        return value

def catalog():
    return [p for p in config()['products'] if p['active']]

def visitor_state(token):
    with db() as con:
        row = con.execute('SELECT * FROM visitors WHERE token=?', (token,)).fetchone()
        return {'points': row['points'], 'consent': bool(row['consent']), 'redeemed': bool(row['redeemed']), 'designs': [json.loads(r['value']) for r in con.execute('SELECT value FROM designs WHERE visitor=? ORDER BY created DESC', (token,))]}


def record_reward(con, token, source, reference, delta):
    if delta:
        con.execute('INSERT INTO reward_ledger VALUES(?,?,?,?,?,?)',(secrets.token_hex(12),token,source,reference,delta,time.time()))

def reward_summary():
    with db() as con:
        row=con.execute('SELECT coalesce(sum(points),0) balance,count(*) accounts,coalesce(sum(CASE WHEN points>0 THEN 1 ELSE 0 END),0) "accountsWithPoints",coalesce(sum(redeemed),0) redemptions FROM visitors').fetchone()
        sources=[dict(r) for r in con.execute('SELECT source,count(*) entries,coalesce(sum(delta),0) points FROM reward_ledger GROUP BY source')]
        first=con.execute('SELECT min(created) FROM reward_ledger').fetchone()[0]
    by_source={r['source']:r['points'] for r in sources}
    return {**dict(row),'openingBalance':by_source.get('opening_balance',0),'earnedTracked':sum(r['points'] for r in sources if r['source'] not in ('opening_balance','redemption')),'spentTracked':-by_source.get('redemption',0),'sources':sources,'trackingStartedAt':first,'scope':'All reward accounts; balances include carried-forward history. Recorded earnings and spend start with the ledger.'}
