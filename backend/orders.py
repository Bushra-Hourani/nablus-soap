"""Customer order requests from the website, delivered to a private admin inbox.

The catalog has no prices and the site takes no payment: an order is a request that the
company confirms by phone (price, delivery and payment), then moves through its statuses.
"""
import json,re,time
from typing import Literal
from pydantic import BaseModel,Field,ConfigDict,field_validator,model_validator
from fastapi import APIRouter,Depends,HTTPException
from . import store

Status=Literal['new','contacted','confirmed','delivered','cancelled']
STATUSES=('new','contacted','confirmed','delivered','cancelled')
Language=Literal['ar','en','nl','de','zh','ko','es','id','ms','tr','ja','fi']

class Item(BaseModel):
    productId:str=Field(min_length=1,max_length=80)
    quantity:int=Field(ge=1,le=50)
class Order(BaseModel):
    model_config=ConfigDict(str_strip_whitespace=True)
    id:str=Field(pattern=r'^[a-zA-Z0-9-]{10,80}$')
    items:list[Item]=Field(min_length=1,max_length=20)
    name:str=Field(min_length=2,max_length=100)
    phone:str=Field(min_length=7,max_length=25)
    city:str=Field(min_length=2,max_length=80)
    address:str=Field(default='',max_length=300)
    notes:str=Field(default='',max_length=1000)
    consent:Literal[True]
    language:Language
    @field_validator('phone')
    @classmethod
    def phone_valid(cls,value:str):
        if not re.fullmatch(r'\+?[0-9][0-9 ()-]{5,22}[0-9]',value):raise ValueError('Enter a valid phone number')
        return value
    @model_validator(mode='after')
    def unique_items(self):
        if len({i.productId for i in self.items})!=len(self.items):raise ValueError('Each product appears once')
        return self
class Progress(BaseModel):
    status:Status

def initialize():
    with store.db() as con:
        con.executescript('''
        CREATE TABLE IF NOT EXISTS orders (id TEXT PRIMARY KEY, visitor TEXT NOT NULL, value TEXT NOT NULL, status TEXT NOT NULL, created REAL NOT NULL);
        ''')

def router(admin,visitor):
    routes=APIRouter()
    @routes.post('/api/orders')
    def submit(data:Order,token=Depends(visitor)):
        catalog={p['id']:p for p in store.catalog() if p.get('active',True)}
        if any(i.productId not in catalog for i in data.items):raise HTTPException(400,'A product in this order is unavailable')
        value=data.model_dump()
        # Names are stored with the order so the inbox stays readable if the catalog changes later.
        value['items']=[{**i,'ar':catalog[i['productId']]['ar'],'en':catalog[i['productId']]['en']} for i in value['items']]
        with store.db() as con:
            con.execute('BEGIN IMMEDIATE')
            existing=con.execute('SELECT visitor,value FROM orders WHERE id=?',(data.id,)).fetchone()
            if existing:
                if existing['visitor']!=token or json.loads(existing['value'])!=value:raise HTTPException(409,'Order reference already used')
                return {'ok':True,'id':data.id}
            if con.execute('SELECT count(*) FROM orders WHERE visitor=? AND created>?',(token,time.time()-3600)).fetchone()[0]>=5:raise HTTPException(429,'Please try again later')
            con.execute('INSERT INTO orders VALUES(?,?,?,?,?)',(data.id,token,json.dumps(value,ensure_ascii=False),'new',time.time()))
        return {'ok':True,'id':data.id}
    @routes.get('/api/admin/orders')
    def inbox(offset:int=0,limit:int=50,status:str='',token=Depends(admin)):
        if offset<0 or not 1<=limit<=500 or status not in ('',)+STATUSES:raise HTTPException(400,'Choose a valid orders page')
        where=' WHERE status=?' if status else ''
        args=(status,) if status else ()
        with store.db() as con:
            items=[{**json.loads(r['value']),'status':r['status'],'created':r['created']} for r in con.execute('SELECT value,status,created FROM orders'+where+' ORDER BY created DESC,id LIMIT ? OFFSET ?',args+(limit,offset))]
            total=con.execute('SELECT count(*) FROM orders'+where,args).fetchone()[0]
            fresh=con.execute("SELECT count(*) FROM orders WHERE status='new'").fetchone()[0]
        return {'items':items,'total':total,'new':fresh}
    @routes.patch('/api/admin/orders/{order_id}')
    def progress(order_id:str,data:Progress,token=Depends(admin)):
        with store.db() as con:
            if not con.execute('SELECT 1 FROM orders WHERE id=?',(order_id,)).fetchone():raise HTTPException(404,'Order not found')
            con.execute('UPDATE orders SET status=? WHERE id=?',(data.status,order_id))
            con.execute('INSERT INTO audit(action,created) VALUES(?,?)',('Updated order status',time.time()))
        return {'ok':True}
    return routes
