from __future__ import annotations
import json
import os
import secrets
import hashlib
import time
from collections import defaultdict, deque
from datetime import datetime, timezone
from typing import Literal, Annotated
from fastapi import Depends, FastAPI, Header, HTTPException, Request, Response
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field, ConfigDict, model_validator
from . import store, soap_rag
from .ai_agent import SoapAgent
from .runtime_config import production,validate_production

validate_production()
store.initialize()
app = FastAPI(title='Nablus Soap Studio API', version='1.0.0')
origins = [o.strip() for o in os.getenv('ALLOWED_ORIGINS', '' if production() else 'http://localhost:8081,http://localhost:8082').split(',') if o.strip()]
app.add_middleware(CORSMiddleware, allow_origins=origins, allow_credentials=True, allow_methods=['GET','POST','PUT','PATCH'], allow_headers=['Content-Type','Authorization'])
agent = SoapAgent()
login_attempts = defaultdict(deque)
ai_attempts = defaultdict(deque)

def iso(): return datetime.now(timezone.utc).isoformat()
def bearer(authorization):
    if not authorization or not authorization.startswith('Bearer '): raise HTTPException(401, 'Authentication required')
    return authorization[7:]
def visitor(authorization: str | None = Header(default=None)):
    token = bearer(authorization)
    with store.db() as con:
        if not con.execute('SELECT 1 FROM visitors WHERE token=?', (token,)).fetchone(): raise HTTPException(401, 'Visitor session expired')
    return token

def trusted_origin(request: Request):
    origin=request.headers.get('origin')
    if origin and origin not in origins and origin.rstrip('/')!=str(request.base_url).rstrip('/'):
        raise HTTPException(403, 'This website is not authorized for company access')

def admin(request: Request, authorization: str | None = Header(default=None)):
    raw=bearer(authorization) if authorization else request.cookies.get('nablus_admin')
    if not raw: raise HTTPException(401,'Authentication required')
    if not authorization and request.method not in ('GET','HEAD','OPTIONS'): trusted_origin(request)
    token=hashlib.sha256(raw.encode()).hexdigest()
    with store.db() as con:
        if not con.execute('SELECT 1 FROM sessions WHERE token=? AND expires>?', (token,time.time())).fetchone():
            # Retain already-issued eight-hour bearer sessions until their original expiry.
            if authorization and con.execute('SELECT 1 FROM sessions WHERE token=? AND expires>?',(raw,time.time())).fetchone(): return raw
            raise HTTPException(401, 'Admin session expired')
    return token

from .world import router as world_router
app.include_router(world_router(admin,visitor))
from .orders import router as orders_router
app.include_router(orders_router(admin,visitor))
from .admin_bi import router as bi_router
app.include_router(bi_router(admin,agent))

@app.middleware('http')
async def private_company_responses(request: Request, call_next):
    response=await call_next(request)
    if request.url.path.startswith('/api/admin/'):
        response.headers['Cache-Control']='no-store'
        response.headers['X-Content-Type-Options']='nosniff'
    return response

class Product(BaseModel):
    model_config = ConfigDict(extra='allow')
    id: str = Field(pattern=r'^[a-z0-9-]{1,60}$')
    ar: str = Field(min_length=1,max_length=100)
    en: str = Field(min_length=1,max_length=100)
    family: str = Field(min_length=1,max_length=40)
    color: str = Field(pattern=r'^#[0-9a-fA-F]{6}$')
    active: bool = True
    featured: bool = False
    description: str = Field(default='',max_length=2000)
    order: int = Field(default=0,ge=0,le=10000)
    imageUrl: str = Field(default='',max_length=2000)
    imageKind: Literal['official','concept']='concept'
    translations: dict[str,dict[str,str]] = Field(default_factory=dict,max_length=12)
    @model_validator(mode='after')
    def content_valid(self):
        if self.imageUrl:
            from urllib.parse import urlsplit
            from ipaddress import ip_address
            url=urlsplit(self.imageUrl)
            if url.scheme!='https' or not url.netloc or url.username or url.password: raise ValueError('Use a stable HTTPS image URL')
            host=url.hostname or ''
            try: private=not ip_address(host).is_global
            except ValueError: private='.' not in host or host.endswith(('.local','.localhost','.internal'))
            if private: raise ValueError('Use a public image URL')
        from .admin_bi import LANGUAGES
        if any(lang not in LANGUAGES or any(k not in ('name','description') or len(v)>2000 for k,v in content.items()) for lang,content in self.translations.items()): raise ValueError('Check product translations')
        return self
class Settings(BaseModel):
    model_config = ConfigDict(extra='allow')
    publicSiteUrl: str = Field(default='https://nablus-soap.onrender.com',max_length=2000)
    contentTranslations: dict[str,dict[str,str]] = Field(default_factory=dict,max_length=12)
    @model_validator(mode='after')
    def content_valid(self):
        from urllib.parse import urlsplit
        from ipaddress import ip_address
        from .admin_bi import LANGUAGES
        url=urlsplit(self.publicSiteUrl)
        host=url.hostname or ''
        try: private=not ip_address(host).is_global
        except ValueError: private=host in ('localhost','localhost.localdomain') or '.' not in host or host.endswith(('.local','.localhost','.internal'))
        if url.scheme!='https' or not host or private or url.username or url.password or url.query or url.fragment: raise ValueError('Use a public HTTPS website URL')
        if any(lang not in LANGUAGES or any(k not in ('title','body','storyHeadline','storyLead','storyMission') or len(v)>2000 for k,v in content.items()) for lang,content in self.contentTranslations.items()): raise ValueError('Check content translations')
        return self
    storyVideoUrl: str = Field(default='', max_length=2000)
    storyHeadlineAr: str = Field(default=store.EXPERIENCE_DEFAULTS['storyHeadlineAr'], max_length=2000)
    storyHeadlineEn: str = Field(default=store.EXPERIENCE_DEFAULTS['storyHeadlineEn'], max_length=2000)
    storyLeadAr: str = Field(default=store.EXPERIENCE_DEFAULTS['storyLeadAr'], max_length=2000)
    storyLeadEn: str = Field(default=store.EXPERIENCE_DEFAULTS['storyLeadEn'], max_length=2000)
    storyMissionAr: str = Field(default=store.EXPERIENCE_DEFAULTS['storyMissionAr'], max_length=2000)
    storyMissionEn: str = Field(default=store.EXPERIENCE_DEFAULTS['storyMissionEn'], max_length=2000)
    projectInterviews: int = Field(default=0, ge=0, le=100000)
    projectTesters: int = Field(default=0, ge=0, le=100000)
    projectVideos: int = Field(default=0, ge=0, le=100000)
    projectCarousels: int = Field(default=0, ge=0, le=100000)
    projectStories: int = Field(default=0, ge=0, le=100000)
    projectInteractiveStories: int = Field(default=0, ge=0, le=100000)
    projectProductId: str = Field(default=store.EXPERIENCE_DEFAULTS['projectProductId'], max_length=2000)
    projectAudience: str = Field(default=store.EXPERIENCE_DEFAULTS['projectAudience'], max_length=2000)
    projectChallenge: str = Field(default=store.EXPERIENCE_DEFAULTS['projectChallenge'], max_length=2000)
    projectEvidence: str = Field(default=store.EXPERIENCE_DEFAULTS['projectEvidence'], max_length=6000)
    projectMetric: str = Field(default=store.EXPERIENCE_DEFAULTS['projectMetric'], max_length=2000)
    projectGoal: int = Field(default=15, ge=1, le=100000)
    titleAr: str = Field(max_length=250)
    titleEn: str = Field(max_length=250)
    bodyAr: str = Field(max_length=1000)
    bodyEn: str = Field(max_length=1000)
    storyAr: str = Field(max_length=4000)
    storyEn: str = Field(max_length=4000)
    pointsPerDesign: int = Field(ge=0,le=500)
    pointsPerReview: int = Field(ge=0,le=100)
    rewardCost: int = Field(ge=1,le=10000)
    rewardLabel: str = Field(min_length=1,max_length=50)
    rewardsEnabled: bool
    assistantEnabled: bool
class Campaign(BaseModel):
    id: str = Field(pattern=r'^[a-zA-Z0-9-]{1,60}$')
    name: str = Field(min_length=1,max_length=120)
    productId: str = Field(max_length=60)
    active: bool
class Configuration(BaseModel):
    products: list[Product] = Field(min_length=1,max_length=100)
    settings: Settings
    campaigns: list[Campaign] = Field(max_length=100)
class Login(BaseModel):
    password: str = Field(min_length=1,max_length=250)
    remember: bool = False
class Consent(BaseModel):
    consent: bool
class GiftDetails(BaseModel):
    title: str = Field(min_length=1,max_length=80)
    message: str = Field(max_length=180)
    palette: list[Annotated[str, Field(pattern=r'^#[a-fA-F0-9]{6}$')]] = Field(min_length=3,max_length=3)
CraftGameId=Annotated[str,Field(pattern=r'^craft-[a-z0-9-]{1,65}$')]
class CraftDetails(BaseModel):
    version: Literal[1]
    gameId: CraftGameId
    varietyId: str = Field(pattern=r'^[a-z0-9-]{1,60}$')
    varietyIds: list[Annotated[str,Field(pattern=r'^[a-z0-9-]{1,60}$')]] | None = Field(default=None,min_length=1,max_length=3)
    packagingStyle: Literal['original','traditional','modern','premium']
    color: str = Field(pattern=r'^#[a-fA-F0-9]{6}$')
    pattern: Literal['olive','tiles','plain']
    labelStyle: Literal['classic','arched','band']
    ribbonStyle: Literal['none','linen','gold']
    personalName: str = Field(max_length=24)
    stampStyle: Literal['nablus','olive','initials']
    stampText: str = Field(default='NA',max_length=8)
    skillPoints: int = Field(ge=0,le=10000)
    stageTimesMs: list[Annotated[int,Field(ge=0,le=7200000)]] = Field(min_length=7,max_length=7)
    achievement: Literal['Master Soap Maker']
    @model_validator(mode='after')
    def validate_varieties(self):
        if self.varietyIds is not None and (len(set(self.varietyIds))!=len(self.varietyIds) or self.varietyIds[0]!=self.varietyId):
            raise ValueError('Choose distinct varieties and retain the first selected variety')
        return self
class Design(BaseModel):
    campaign: str | None = Field(default=None, pattern=r'^[a-zA-Z0-9-]{1,60}$')
    id: str = Field(pattern=r'^[a-zA-Z0-9-]{1,80}$')
    ingredients: list[str] = Field(min_length=1,max_length=4)
    color: str = Field(pattern=r'^#[a-fA-F0-9]{6}$')
    shape: Literal['rounded','square','round']
    wrap: Literal['botanical','heritage','minimal']
    stamp: str = Field(max_length=18)
    gift: GiftDetails | None = None
    craft: CraftDetails | None = None
    @model_validator(mode='after')
    def validate_ingredient_limit(self):
        if len(self.ingredients)>3 and (self.craft is None or self.craft.varietyIds is None):
            raise ValueError('Choose up to three ingredients')
        return self
class Review(BaseModel):
    productId: str = Field(max_length=60)
    rating: int = Field(ge=1,le=5)
    text: str = Field(min_length=3,max_length=2000)
class Event(BaseModel):
    id: str = Field(pattern=r'^[a-zA-Z0-9-]{1,80}$')
    type: Literal['qr_scanned','game_started','stage_completed','design_shared','recommendation_clicked','story_viewed','game_level_completed','game_won','soap_selected','ingredient_collected','game_completed','game_abandoned','game_resumed','game_retry','packaging_selected','stamp_selected','reward_earned','market_viewed']
    country: str | None = Field(default=None,pattern=r'^[A-Z]{2}$')
    productId: str | None = Field(default=None,max_length=60)
    campaign: str | None = Field(default=None,max_length=60)
    stage: int | None = Field(default=None,ge=0,le=6)
    language: str | None = Field(default=None,max_length=8)
    gameId: CraftGameId | None = None
    varietyId: str | None = Field(default=None,pattern=r'^[a-z0-9-]{1,60}$')
    varietyIds: list[Annotated[str,Field(pattern=r'^[a-z0-9-]{1,60}$')]] | None = Field(default=None,max_length=3)
    ingredients: list[Annotated[str,Field(pattern=r'^[a-z0-9-]{1,60}$')]] | None = Field(default=None,max_length=4)
    durationMs: int | None = Field(default=None,ge=0,le=7200000)
    packagingStyle: Literal['original','traditional','modern','premium'] | None = None
    color: str | None = Field(default=None,pattern=r'^#[a-fA-F0-9]{6}$')
    pattern: Literal['olive','tiles','plain'] | None = None
    labelStyle: Literal['classic','arched','band'] | None = None
    ribbonStyle: Literal['none','linen','gold'] | None = None
    stampStyle: Literal['nablus','olive','initials'] | None = None
    skillPoints: int | None = Field(default=None,ge=0,le=10000)
    points: int | None = Field(default=None,ge=0,le=100000)
class AssistantTurn(BaseModel):
    role: Literal['user','assistant']
    text: str = Field(min_length=1,max_length=1200)
class AssistantRequest(BaseModel):
    message: str = Field(min_length=1,max_length=1200)
    language: Literal['ar','en','nl','de','zh','ko','es','id','ms','tr','ja','fi'] = 'ar'
    selected_ingredients: list[str] = Field(default_factory=list,max_length=3)
    generate: bool = True
    use_cache: bool = True
    history: list[AssistantTurn] = Field(default_factory=list,max_length=6)
    client_version: int = Field(default=1,ge=1,le=2)
class RecommendationRequest(BaseModel):
    interests: list[str] = Field(default_factory=list,max_length=12)
    language: str = Field(default='ar',max_length=8)
class ReviewAnalysis(BaseModel):
    text: str = Field(min_length=1,max_length=3000)
    language: str = Field(default='ar',max_length=8)

@app.get('/api/health')
def health():
    # Liveness checks the persistent database, never a laptop-local LLM.
    with store.db() as con:con.execute('SELECT 1').fetchone()
    return {'status':'ok','service':'nablus-soap-ai','provider_configured':agent.provider=='knowledge' or agent.provider=='ollama' and agent.local_allowed,'database':store.database_kind(),'assistant_status':'/api/ai/assistant/status'}
@app.get('/api/config')
def public_config():
    cfg = store.config()
    return {**cfg, 'settings':{key:value for key,value in cfg['settings'].items() if not key.startswith('project')}, 'products':[p for p in cfg['products'] if p['active']], 'campaigns':[c for c in cfg['campaigns'] if c['active']]}
@app.post('/api/visitor')
def open_visitor(authorization: str | None = Header(default=None)):
    if authorization: token = visitor(authorization)
    else:
        token = secrets.token_urlsafe(32)
        with store.db() as con: con.execute('INSERT INTO visitors(token) VALUES(?)',(token,))
    return {'token':token, **store.visitor_state(token)}
@app.post('/api/consent')
def consent(data: Consent, token: str = Depends(visitor)):
    with store.db() as con:
        con.execute('UPDATE visitors SET consent=? WHERE token=?',(int(data.consent),token))
        if not data.consent: con.execute('DELETE FROM events WHERE visitor=?',(token,))
    return {'ok':True, **store.visitor_state(token)}
@app.post('/api/events')
def events(data: Event, token: str = Depends(visitor)):
    if not store.visitor_state(token)['consent']: raise HTTPException(403,'Analytics consent is required')
    cfg=store.config()
    if data.type=='market_viewed':
        from .world import directory
        if not data.country or not any(c['code']==data.country and c['active'] for c in directory()['countries']): raise HTTPException(400,'Choose an available country')
    known={p['id'] for p in store.catalog()}
    if data.varietyIds is not None and (len(set(data.varietyIds))!=len(data.varietyIds) or any(i not in known for i in data.varietyIds)): raise HTTPException(400,'Choose available distinct soap varieties')
    if data.ingredients and len(data.ingredients)>3 and not data.gameId: raise HTTPException(400,'Extra base ingredient is only available for factory games')
    if data.varietyId and data.varietyId not in known: raise HTTPException(400,'Unknown soap variety')
    if data.ingredients and any(i not in known for i in data.ingredients): raise HTTPException(400,'Unknown ingredients')
    if data.campaign and not any(c['id']==data.campaign and c['active'] for c in cfg['campaigns']): raise HTTPException(400,'Campaign is not active')
    value={**data.model_dump(exclude_none=True),'createdAt':iso()}
    with store.db() as con: con.execute('INSERT OR IGNORE INTO events VALUES(?,?,?,?)',(data.id,token,json.dumps(value),time.time()))
    return {'ok':True}
@app.post('/api/designs')
def save_design(data: Design, token: str = Depends(visitor)):
    cfg=store.config()
    if data.campaign and not any(c['id']==data.campaign for c in cfg['campaigns']): raise HTTPException(400, 'Unknown campaign')
    if len(set(data.ingredients))!=len(data.ingredients) or any(i not in {p['id'] for p in store.catalog()} for i in data.ingredients): raise HTTPException(400,'Choose available ingredients')
    if data.craft and (data.craft.gameId!=data.id or data.craft.varietyId not in data.ingredients): raise HTTPException(400,'Craft design must retain its selected variety and game ID')
    if data.craft and data.craft.varietyIds is not None:
        expected={'olive-oil',*data.craft.varietyIds}
        if set(data.ingredients)!=expected: raise HTTPException(400,'Retain every selected variety and the olive-oil base')
    value={**data.model_dump(exclude_none=True),'createdAt':iso()}
    awarded=0
    with store.db() as con:
        con.execute('BEGIN IMMEDIATE')
        existing=con.execute('SELECT visitor FROM designs WHERE id=?',(data.id,)).fetchone()
        if existing:
            if existing['visitor']!=token: raise HTTPException(409,'Design ID is already used')
        else:
            if con.execute('SELECT count(*) FROM designs WHERE visitor=?',(token,)).fetchone()[0]>=50: raise HTTPException(400,'Design library is full')
            con.execute('INSERT INTO designs VALUES(?,?,?,?)',(data.id,token,json.dumps(value,ensure_ascii=False),time.time()))
            if cfg['settings']['rewardsEnabled']:
                awarded=cfg['settings']['pointsPerDesign']
                con.execute('UPDATE visitors SET points=points+? WHERE token=?',(awarded,token))
                store.record_reward(con,token,'factory_saved' if data.craft else 'gift_saved' if data.gift else 'earlier_saved',data.id,awarded)
    return {'ok':True,'points_awarded':awarded,**store.visitor_state(token)}
@app.post('/api/reviews')
def review(data: Review, token: str = Depends(visitor)):
    if data.productId not in {p['id'] for p in store.catalog()}: raise HTTPException(404,'Product unavailable')
    value={**data.model_dump(),'id':secrets.token_hex(12),'createdAt':iso(),'reviewed':False}
    with store.db() as con:
        con.execute('BEGIN IMMEDIATE')
        if con.execute('SELECT 1 FROM reviews WHERE visitor=? AND product=?',(token,data.productId)).fetchone(): raise HTTPException(409,'You already reviewed this product')
        con.execute('INSERT INTO reviews VALUES(?,?,?,?,0,?)',(value['id'],token,data.productId,json.dumps(value,ensure_ascii=False),time.time()))
        cfg=store.config()
        if cfg['settings']['rewardsEnabled']:
            con.execute('UPDATE visitors SET points=points+? WHERE token=?',(cfg['settings']['pointsPerReview'],token))
            store.record_reward(con,token,'review',value['id'],cfg['settings']['pointsPerReview'])
    return {'ok':True,**store.visitor_state(token)}
@app.post('/api/rewards/redeem')
def redeem(token: str = Depends(visitor)):
    settings=store.config()['settings']
    if not settings['rewardsEnabled']: raise HTTPException(400,'Rewards are paused')
    with store.db() as con:
        con.execute('BEGIN IMMEDIATE')
        row=con.execute('SELECT * FROM visitors WHERE token=?',(token,)).fetchone()
        if row['redeemed']: raise HTTPException(409,'Reward already redeemed')
        if row['points']<settings['rewardCost']: raise HTTPException(400,'Not enough points')
        con.execute('UPDATE visitors SET points=points-?,redeemed=1 WHERE token=?',(settings['rewardCost'],token))
        store.record_reward(con,token,'redemption','reward',-settings['rewardCost'])
    return {'code':settings['rewardLabel'],'prototype_reward':True,**store.visitor_state(token)}
@app.post('/api/admin/login')
def login(data: Login, request: Request, response: Response):
    trusted_origin(request)
    key=request.client.host if request.client else 'local'
    attempts=login_attempts[key]
    while attempts and attempts[0]<time.time()-300: attempts.popleft()
    if len(attempts)>=8: raise HTTPException(429,'Try again in five minutes')
    password=os.getenv('ADMIN_PASSWORD','')
    if len(password)<12: raise HTTPException(503,'Company access is temporarily unavailable. Contact your administrator.')
    attempts.append(time.time())
    if not secrets.compare_digest(data.password.encode(),password.encode()): raise HTTPException(401,'Incorrect password')
    token=secrets.token_urlsafe(40)
    duration=24*3600 if data.remember else 8*3600
    expires=time.time()+duration
    with store.db() as con:
        con.execute('DELETE FROM sessions WHERE expires<?',(time.time(),))
        con.execute('INSERT INTO sessions VALUES(?,?)',(hashlib.sha256(token.encode()).hexdigest(),expires))
    attempts.clear()
    if data.remember:
        response.set_cookie('nablus_admin',token,httponly=True,secure=production() or request.url.scheme=='https',samesite='lax',path='/api/admin',max_age=duration)
    else: response.delete_cookie('nablus_admin',path='/api/admin')
    response.headers['Cache-Control']='no-store'
    return {'token':token,'expiresAt':expires,'remembered':data.remember}
@app.get('/api/admin/session')
def admin_session(response: Response, token: str = Depends(admin)):
    response.headers['Cache-Control']='no-store'
    with store.db() as con: expires=con.execute('SELECT expires FROM sessions WHERE token=?',(token,)).fetchone()['expires']
    return {'authenticated':True,'expiresAt':expires}
@app.post('/api/admin/logout')
def logout(response: Response, token: str = Depends(admin)):
    with store.db() as con: con.execute('DELETE FROM sessions WHERE token=?',(token,))
    response.delete_cookie('nablus_admin',path='/api/admin')
    return {'ok':True}
@app.get('/api/admin/overview')
def overview(token: str = Depends(admin)):
    with store.db() as con:
        event_rows=con.execute('SELECT value FROM events ORDER BY created DESC LIMIT 10000').fetchall()
        # Designs enter aggregate insights only for visitors who opted in.
        design_rows=con.execute('SELECT d.value FROM designs d JOIN visitors v ON d.visitor=v.token WHERE v.consent=1 ORDER BY d.created DESC LIMIT 10000').fetchall()
        reviews=[{**json.loads(r['value']),'reviewed':bool(r['reviewed'])} for r in con.execute('SELECT value,reviewed FROM reviews ORDER BY created DESC LIMIT 1000')]
        audit=[dict(r) for r in con.execute('SELECT action,created FROM audit ORDER BY id DESC LIMIT 30')]
    return {**store.config(),'rewardSummary':store.reward_summary(),'events':[json.loads(r['value']) for r in event_rows],'designs':[json.loads(r['value']) for r in design_rows],'reviews':reviews,'audit':audit,'provider_configured': agent.provider_status()['provider_configured'],'scope':'Recorded events (up to 10,000), opted-in designs (up to 10,000), latest 1,000 reviews'}
@app.put('/api/admin/config')
def update_config(data: Configuration, token: str = Depends(admin)):
    if len({p.id for p in data.products})!=len(data.products): raise HTTPException(400,'Duplicate product ID')
    if len({c.id for c in data.campaigns})!=len(data.campaigns): raise HTTPException(400,'Duplicate campaign ID')
    if any(c.productId not in {p.id for p in data.products} for c in data.campaigns): raise HTTPException(400,'Invalid campaign product')
    if data.settings.storyVideoUrl:
        from urllib.parse import urlsplit
        try: parsed=urlsplit(data.settings.storyVideoUrl)
        except ValueError: raise HTTPException(400,'Enter a valid video URL')
        if parsed.scheme not in {'http','https'} or not parsed.netloc or parsed.username or parsed.password: raise HTTPException(400,'Use a public HTTP(S) video URL without credentials')
    value=data.model_dump()
    if data.settings.projectProductId and data.settings.projectProductId not in {p.id for p in data.products}: raise HTTPException(400,'Choose a valid focus product')
    if data.settings.projectMetric not in {'qr_scanned','game_started','designs_saved','recommendation_clicked'}: raise HTTPException(400,'Choose a supported project metric')
    with store.db() as con:
        con.execute('UPDATE config SET value=? WHERE id=1',(json.dumps(value,ensure_ascii=False),))
        con.execute('INSERT INTO audit(action,created) VALUES(?,?)',('Updated products, settings or campaigns',time.time()))
    return {'ok':True}
@app.patch('/api/admin/reviews/{review_id}')
def moderate(review_id: str, token: str = Depends(admin)):
    with store.db() as con:
        cursor=con.execute('UPDATE reviews SET reviewed=1 WHERE id=?',(review_id,))
        if not cursor.rowcount: raise HTTPException(404,'Review not found')
        con.execute('INSERT INTO audit(action,created) VALUES(?,?)',('Reviewed customer feedback',time.time()))
    return {'ok':True}
@app.get('/api/ai/assistant/status')
def assistant_status():
    return {**agent.provider_status(),'retrieval_method':'bm25','knowledge_passages':len(soap_rag.documents('en')),'scope':'soap_and_soap_site'}

@app.post('/api/ai/assistant')
async def assistant(data: AssistantRequest, token: str = Depends(visitor)):
    if not store.config()['settings']['assistantEnabled']: raise HTTPException(403,'Assistant is paused')
    if not data.generate and data.client_version<2:
        message='تم تحديث المساعد. أعد تحميل الصفحة مرة واحدة لبدء النسخة الجديدة من المحادثة.' if data.language=='ar' else 'The guide has been updated. Reload the page once to use the new conversation version.'
        return {'answer':message,'provider_connected':False,'mode':'unavailable','sources':[],'needs_generation':False,'retrieval_method':'bm25'}
    recent=ai_attempts[('refine:' if data.generate else 'sources:')+token]
    while recent and recent[0]<time.time()-60: recent.popleft()
    if len(recent)>=12: raise HTTPException(429,'Please wait a minute')
    recent.append(time.time())
    result=await agent.answer(data.message,data.language,data.selected_ingredients,generate=data.generate,history=[turn.model_dump() for turn in data.history],use_cache=data.use_cache)
    return {'answer':result.text,'provider_connected':result.provider_connected,'mode':result.mode,'sources':result.sources,'needs_generation':result.needs_generation,'generation_count':result.generation_count,'cached':result.cached,'retrieval_method':'bm25'}
@app.post('/api/ai/recommendations')
def recommendations(data: RecommendationRequest): return {'items':agent.recommend(data.interests,data.language),'mode':'catalog_rules'}
@app.post('/api/ai/review-insights')
def review_insights(data: ReviewAnalysis, token: str = Depends(admin)): return agent.analyze_review(data.text,data.language)
@app.get('/')
def root(): return {'name':'Nablus Soap Studio','docs':'/docs','health':'/api/health'}


# AI Studio: customer tools are scoped to a visitor; company tools require an admin session.
from .ai_studio import StudioAI, MatchRequest, DesignRequest, MarketingRequest, local_matches, marketing_draft
studio = StudioAI()

def studio_limit(identity: str):
    recent = ai_attempts['studio:'+identity]
    while recent and recent[0] < time.time()-60:
        recent.popleft()
    if len(recent) >= 12:
        raise HTTPException(429, 'Please wait a minute before making another studio request')
    recent.append(time.time())

def record_ai_run(kind: str, result: dict):
    run_id = secrets.token_hex(12)
    with store.db() as con:
        con.execute('INSERT INTO ai_runs VALUES(?,?,?,?)', (run_id, kind, result['mode'], time.time()))
    return {**result, 'run_id':run_id}

def customer_studio_enabled():
    if not store.config()['settings']['assistantEnabled']:
        raise HTTPException(403, 'The company AI studio is paused')

@app.get('/api/ai/studio/status')
def studio_status():
    return {'enabled':store.config()['settings']['assistantEnabled'], 'provider_configured':bool(studio.key), 'image_generation':False}

@app.post('/api/ai/studio/match')
def studio_match(data: MatchRequest, token: str = Depends(visitor)):
    customer_studio_enabled()
    studio_limit(token)
    return record_ai_run('match', local_matches(data, store.catalog()))

@app.post('/api/ai/studio/design')
async def studio_design(data: DesignRequest, token: str = Depends(visitor)):
    customer_studio_enabled()
    studio_limit(token)
    try:
        result = await studio.design(data, store.catalog())
    except ValueError as error:
        raise HTTPException(400, str(error))
    return record_ai_run('design', result)

@app.post('/api/admin/ai/studio')
async def admin_studio(data: MarketingRequest, token: str = Depends(admin)):
    studio_limit(token)
    try:
        result = await marketing_draft(studio, data)
    except ValueError as error:
        raise HTTPException(400, str(error))
    return record_ai_run(data.task, result)

@app.get('/api/admin/ai/runs')
def ai_runs(token: str = Depends(admin)):
    with store.db() as con:
        rows = [dict(row) for row in con.execute('SELECT id,kind,mode,created FROM ai_runs ORDER BY created DESC LIMIT 30')]
    return {'items':rows, 'privacy':'Operational metadata only. No raw prompts, customer review text or visitor identifiers are stored in this log.'}

# Mount last so static files never shadow API routes.
if os.getenv('SOAP_WEB_DIST'):
    from .web import attach_website
    attach_website(app,os.environ['SOAP_WEB_DIST'])
