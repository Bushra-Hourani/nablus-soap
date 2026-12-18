import os
import sys
import time
import json
from pathlib import Path
root=Path(__file__).resolve().parent.parent
sys.path.insert(0,str(root))
os.environ.update(DATABASE_URL='',SOAP_ENV='',RENDER='',SOAP_DB_PATH=str(root/'.tools'/('admin-browser-'+str(time.time_ns())+'.sqlite')),SOAP_CHAT_PROVIDER='knowledge',ADMIN_PASSWORD=os.environ['ADMIN_QA_PASSWORD'],AI_API_KEY='',SOAP_WEB_DIST=str(root/'dist'),ALLOWED_ORIGINS='http://127.0.0.1:8110')
from backend import store,main
with store.db() as con:
    for i in range(3):
        visitor='qa-customer-'+str(i);con.execute('INSERT INTO visitors(token,consent) VALUES(?,?)',(visitor,1));now=time.time()-100+i
        for j,(kind,stage) in enumerate([('qr_scanned',None),('game_started',None),*[('stage_completed',s) for s in range(6)],('game_completed',6)]):
            value={'id':f'event-{i}-{j}','type':kind,'campaign':'factory','productId':'fig','createdAt':main.iso()}
            if kind!='qr_scanned':value['gameId']='craft-qa-'+str(i)
            if stage is not None:value['stage']=stage
            con.execute('INSERT INTO events VALUES(?,?,?,?)',(value['id'],visitor,json.dumps(value),now+j))
        review={'id':'review-'+str(i),'productId':'fig','rating':5-i,'text':['Beautiful packaging and soap','Great soap','Packaging could be improved'][i],'createdAt':main.iso()}
        con.execute('INSERT INTO reviews VALUES(?,?,?,?,?,?)',(review['id'],visitor,'fig',json.dumps(review),0,now))
        con.execute('UPDATE visitors SET points=15 WHERE token=?',(visitor,));store.record_reward(con,visitor,'review','fig',15)
# Explicit provenance for disposable QA data, never for the user's database.
from backend import admin_bi
original_report=admin_bi.report
def demo_report(*args,**kwargs):
    result=original_report(*args,**kwargs)
    result['source']='demo'
    return result
admin_bi.report=demo_report
with store.db() as con:
    for i in range(3):
        design={'id':'qa-design-'+str(i),'createdAt':main.iso(),'ingredients':['fig'],'color':'#96a47c','shape':'rounded','wrap':'heritage','stamp':'NABLUS','craft':{'gameId':'craft-qa-'+str(i),'varietyId':'fig','packagingStyle':['original','traditional','modern'][i],'stampStyle':'olive','color':'#96a47c','skillPoints':10}}
        con.execute('INSERT INTO designs VALUES(?,?,?,?)',(design['id'],'qa-customer-'+str(i),json.dumps(design),time.time()-30+i))
import uvicorn
uvicorn.run(main.app,host='127.0.0.1',port=8110)
