"""Editable public world directory and private distributor/availability inbox."""
import json,re,time,secrets
from pathlib import Path
from typing import Literal
from urllib.parse import urlsplit
from datetime import date
from pydantic import BaseModel,Field,field_validator,model_validator,ConfigDict
from fastapi import APIRouter,Depends,HTTPException
from . import store

DEFAULTS=json.loads((Path(__file__).resolve().parents[1]/'shared/world.json').read_text(encoding='utf-8'))
WorldLanguage=Literal['ar','en','nl','de','zh','ko','es','id','ms','tr','ja','fi']
def web_url(value):
    if not value:return value
    p=urlsplit(value)
    if p.scheme!='https' or not p.hostname or p.username or p.password or any(c in value for c in '\r\n<>'):
        raise ValueError('Use a public HTTPS link without credentials')
    return value
class Country(BaseModel):
    code:str=Field(pattern=r'^[A-Z]{2}$')
    ar:str=Field(min_length=1,max_length=80)
    en:str=Field(min_length=1,max_length=80)
    names:dict[WorldLanguage,str]=Field(default_factory=dict)
    lat:float=Field(ge=-60,le=85,allow_inf_nan=False)
    lon:float=Field(ge=-180,le=180,allow_inf_nan=False)
    active:bool=True
    kind:Literal['inquiry','distributor','retailer']='inquiry'
    partner:str=Field(default='',max_length=120)
    url:str=Field(default='',max_length=1000)
    sourceUrl:str=Field(default='',max_length=1000)
    verifiedOn:str=Field(default='',max_length=10)
    noteAr:str=Field(default='',max_length=600)
    noteEn:str=Field(default='',max_length=600)
    _urls=field_validator('url','sourceUrl')(web_url)
    @model_validator(mode='after')
    def verified_link(self):
        if self.kind!='inquiry':
            if not all([self.partner.strip(),self.url,self.sourceUrl,self.verifiedOn]):raise ValueError('Partner links require a name, evidence URL and verification date')
            date.fromisoformat(self.verifiedOn)
        return self
class Contact(BaseModel):
    email:str=Field(max_length=150)
    phone:str=Field(pattern=r'^\+[0-9]{7,15}$')
    fax:str=Field(default='',pattern=r'^(\+[0-9]{7,15})?$')
    mobile:str=Field(default='',pattern=r'^(\+[0-9]{7,15})?$')
    addressAr:str=Field(min_length=1,max_length=200)
    addressEn:str=Field(min_length=1,max_length=200)
    sourceUrl:str=Field(max_length=1000)
    _source=field_validator('sourceUrl')(web_url)
    @field_validator('email')
    @classmethod
    def email_valid(cls,v):
        if not re.fullmatch(r'[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+',v):raise ValueError('Enter a valid email')
        return v
class Directory(BaseModel):
    countries:list[Country]=Field(min_length=1,max_length=60)
    contact:Contact
    @model_validator(mode='after')
    def unique(self):
        if len({c.code for c in self.countries})!=len(self.countries):raise ValueError('Country codes must be unique')
        return self
class Inquiry(BaseModel):
    model_config=ConfigDict(str_strip_whitespace=True)
    id:str=Field(pattern=r'^[a-zA-Z0-9-]{10,80}$')
    country:str=Field(pattern=r'^[A-Z]{2}$')
    kind:Literal['availability','distributor']
    name:str=Field(min_length=2,max_length=100)
    email:str=Field(min_length=5,max_length=150)
    company:str=Field(default='',max_length=150)
    phone:str=Field(default='',max_length=40)
    message:str=Field(min_length=10,max_length=2000)
    consent:Literal[True]
    language:WorldLanguage
    _email=field_validator('email')(Contact.email_valid.__func__)
class Progress(BaseModel):
    status:Literal['new','contacted','closed']

def initialize():
    with store.db() as con:
        con.executescript('''
        CREATE TABLE IF NOT EXISTS world_directory (id INTEGER PRIMARY KEY, value TEXT NOT NULL);
        CREATE TABLE IF NOT EXISTS distribution_requests (id TEXT PRIMARY KEY, visitor TEXT NOT NULL, value TEXT NOT NULL, status TEXT NOT NULL, created REAL NOT NULL);
        CREATE TABLE IF NOT EXISTS world_migrations (id TEXT PRIMARY KEY);
        ''')
        con.execute('BEGIN IMMEDIATE')
        con.execute('INSERT OR IGNORE INTO world_directory VALUES (1,?)',(json.dumps(DEFAULTS,ensure_ascii=False),))
        migration='add-netherlands-v1'
        if not con.execute('SELECT 1 FROM world_migrations WHERE id=?',(migration,)).fetchone():
            saved=json.loads(con.execute('SELECT value FROM world_directory WHERE id=1').fetchone()['value'])
            if not any(c['code']=='NL' for c in saved['countries']):
                saved['countries'].append(next(c for c in DEFAULTS['countries'] if c['code']=='NL'))
                con.execute('UPDATE world_directory SET value=? WHERE id=1',(json.dumps(saved,ensure_ascii=False),))
            # Record once so a later admin decision to hide/remove NL is respected.
            con.execute('INSERT INTO world_migrations VALUES (?)',(migration,))
def directory():
    with store.db() as con:return json.loads(con.execute('SELECT value FROM world_directory WHERE id=1').fetchone()['value'])
def router(admin,visitor):
    routes=APIRouter()
    @routes.get('/api/world')
    def public():
        data=directory()
        # Unverified draft links never become public clickable recommendations.
        data['countries']=[{**c,**({'url':'','sourceUrl':'','verifiedOn':'','partner':''} if c['kind']=='inquiry' else {})} for c in data['countries'] if c['active']]
        return data
    @routes.get('/api/admin/world')
    def read(token=Depends(admin)):return directory()
    @routes.put('/api/admin/world')
    def edit(data:Directory,token=Depends(admin)):
        with store.db() as con:
            con.execute('UPDATE world_directory SET value=? WHERE id=1',(json.dumps(data.model_dump(),ensure_ascii=False),))
            con.execute('INSERT INTO audit(action,created) VALUES(?,?)',('Updated world directory and contact details',time.time()))
        return {'ok':True}
    @routes.post('/api/world/requests')
    def submit(data:Inquiry,token=Depends(visitor)):
        cfg=directory();country=next((c for c in cfg['countries'] if c['code']==data.country and c['active']),None)
        if not country:raise HTTPException(400,'Choose an available country')
        value=data.model_dump();value['countryAr']=country['ar'];value['countryEn']=country['en']
        with store.db() as con:
            con.execute('BEGIN IMMEDIATE')
            existing=con.execute('SELECT visitor,value FROM distribution_requests WHERE id=?',(data.id,)).fetchone()
            if existing:
                if existing['visitor']!=token or json.loads(existing['value'])!=value:raise HTTPException(409,'Request reference already used')
                return {'ok':True,'id':data.id}
            if con.execute('SELECT count(*) FROM distribution_requests WHERE visitor=? AND created>?',(token,time.time()-3600)).fetchone()[0]>=5:raise HTTPException(429,'Please try again later')
            con.execute('INSERT INTO distribution_requests VALUES(?,?,?,?,?)',(data.id,token,json.dumps(value,ensure_ascii=False),'new',time.time()))
        return {'ok':True,'id':data.id}
    @routes.get('/api/admin/world/requests')
    def inbox(offset:int=0,limit:int=200,status:str='',token=Depends(admin)):
        if offset<0 or not 1<=limit<=500 or status not in ('','new','contacted','closed'): raise HTTPException(400,'Choose a valid inbox page')
        where=' WHERE status=?' if status else ''
        args=(status,) if status else ()
        with store.db() as con:
            items=[{**json.loads(r['value']),'status':r['status'],'created':r['created']} for r in con.execute('SELECT value,status,created FROM distribution_requests'+where+' ORDER BY created DESC,id LIMIT ? OFFSET ?',args+(limit,offset))]
            total=con.execute('SELECT count(*) FROM distribution_requests'+where,args).fetchone()[0]
        return {'items':items,'total':total}
    @routes.patch('/api/admin/world/requests/{request_id}')
    def progress(request_id:str,data:Progress,token=Depends(admin)):
        with store.db() as con:
            if not con.execute('SELECT 1 FROM distribution_requests WHERE id=?',(request_id,)).fetchone():raise HTTPException(404,'Request not found')
            con.execute('UPDATE distribution_requests SET status=? WHERE id=?',(data.status,request_id))
            con.execute('INSERT INTO audit(action,created) VALUES(?,?)',('Updated distribution request status',time.time()))
        return {'ok':True}
    return routes
