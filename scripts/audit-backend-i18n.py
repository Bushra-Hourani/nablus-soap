"""Inventory public backend copy without importing the app or opening a database."""
import ast,json,re
from pathlib import Path
root=Path(__file__).resolve().parent.parent
p=root/'artifacts/i18n-source-inventory.json';inventory=json.loads(p.read_text(encoding='utf-8'))
entries={x['source']:x for x in inventory['entries']}
seeds_path=root/'.tools/i18n-seeds.json';seeds=json.loads(seeds_path.read_text(encoding='utf-8'))
def text(node):
    if isinstance(node,ast.Constant) and isinstance(node.value,str):return node.value
    if isinstance(node,ast.JoinedStr):return ''.join(v.value if isinstance(v,ast.Constant) else '{'+str(i)+'}' for i,v in enumerate(node.values))
    return None
def add(source,file,arabic=None):
    if not source or not re.search('[A-Za-z]{2}',source) or re.search('[\u0600-\u06ff]',source) or source.startswith(('http:','https:','SELECT ','INSERT ','UPDATE ','CREATE ','PRAGMA ')):return
    source=source.strip()
    if not source or len(source)>3000:return
    if source not in entries:entries[source]={'source':source,'files':[file],'kinds':['backend-public']}
    if arabic:seeds['ar'][source]=arabic
for file in (root/'backend').glob('*.py'):
    if file.name.startswith('test_'):continue
    tree=ast.parse(file.read_text(encoding='utf-8-sig'));name=str(file.relative_to(root))
    for n in ast.walk(tree):
        if isinstance(n,ast.Call):
            method=n.func.id if isinstance(n.func,ast.Name) else n.func.attr if isinstance(n.func,ast.Attribute) else ''
            if method in ('label','t') and len(n.args)>=2:add(text(n.args[1]),name,text(n.args[0]))
            if method=='add' and file.name=='soap_rag.py' and len(n.args)>=5:
                # Approved RAG document titles/bodies use the bilingual add()
                # helper. These become visible assistant answers and sources.
                for ar_index,en_index in ((1,2),(3,4)):
                    ar_node,en_node=n.args[ar_index],n.args[en_index]
                    add(text(en_node),name,text(ar_node))
                    if isinstance(en_node,ast.BinOp) and isinstance(en_node.op,ast.Add):
                        add(text(en_node.left),name,text(ar_node.left) if isinstance(ar_node,ast.BinOp) else None)
                        add(text(en_node.right),name)
            if method=='HTTPException':
                if len(n.args)>1:add(text(n.args[1]),name)
                for k in n.keywords:
                    if k.arg=='detail':add(text(k.value),name)
        if isinstance(n,ast.IfExp):
            a,e=text(n.body),text(n.orelse)
            if a and e and re.search('[\u0600-\u06ff]',a):add(e,name,a)
        if isinstance(n,ast.Dict):
            for key,value in zip(n.keys,n.values):
                if isinstance(key,ast.Constant) and key.value in ('text','answer','title','summary','body','description','limits','note','reason','cta','message','detail'):add(text(value),name)
inventory['entries']=sorted(entries.values(),key=lambda x:x['source']);inventory['count']=len(entries)
p.write_text(json.dumps(inventory,ensure_ascii=False,indent=2),encoding='utf-8');seeds_path.write_text(json.dumps(seeds,ensure_ascii=False,indent=2),encoding='utf-8')
print('Public sources:',len(entries),'words:',sum(len(x.split()) for x in entries))
