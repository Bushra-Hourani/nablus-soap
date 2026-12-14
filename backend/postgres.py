"""Small DB-API adapter for the existing parameterized repository queries.

SQLite remains the development database. PostgreSQL provides durable free-tier
hosting without rewriting or discarding visitor, reward and design records.
"""
class Record(dict):
    def __getitem__(self,key):
        return list(self.values())[key] if isinstance(key,int) else super().__getitem__(key)

def record_factory(cursor):
    columns=[column.name for column in cursor.description] if cursor.description else []
    return lambda values:Record(zip(columns,values))

class Connection:
    def __init__(self,url):
        import psycopg
        self.connection=psycopg.connect(url,connect_timeout=10,row_factory=record_factory)

    def execute(self,sql,params=()):
        if sql.strip().upper()=='BEGIN IMMEDIATE':
            # Serialize idempotent save/review/redemption transactions across workers.
            return self.connection.execute('SELECT pg_advisory_xact_lock(73428119)')
        ignore=sql.lstrip().upper().startswith('INSERT OR IGNORE INTO ')
        if ignore:sql=sql.replace('INSERT OR IGNORE INTO','INSERT INTO',1).rstrip(';')+' ON CONFLICT DO NOTHING'
        return self.connection.execute(sql.replace('?','%s'),params)

    def executescript(self,sql):
        sql=sql.replace('id INTEGER PRIMARY KEY, action','id BIGSERIAL PRIMARY KEY, action').replace(' REAL',' DOUBLE PRECISION')
        for statement in sql.split(';'):
            if statement.strip():self.execute(statement)

    def commit(self):self.connection.commit()
    def rollback(self):self.connection.rollback()
    def close(self):self.connection.close()
