"""Inspect the Git candidate set without printing secret values."""
import re,subprocess
from pathlib import Path

root=Path(__file__).resolve().parents[1]
def git(*args):return subprocess.check_output(['git',*args],cwd=root).decode('utf-8-sig').splitlines()
files=sorted(set(git('ls-files','--cached')+git('ls-files','--others','--exclude-standard')))
secrets=[]
for file in (root/'.env',root/'backend/.env'):
    if not file.exists():continue
    for line in file.read_text(encoding='utf-8-sig').splitlines():
        key,separator,value=line.partition('=');value=value.strip().strip('"\'')
        if separator and re.search(r'PASSWORD|API_KEY|TOKEN|SECRET|DATABASE_URL',key) and len(value)>=12:secrets.append(value)
private=re.compile(r'(^|/)(?:\.env(?:\..+)?|\.browser[^/]*|\.tools|\.venv|node_modules|data|backups)(/|$)|\.(?:db|sqlite3?|pem|key|log)$')
patterns=[re.compile(r'AIza[A-Za-z0-9_-]{30,}'),re.compile(r'(?:ghp_|github_pat_|sk-proj-)[A-Za-z0-9_-]{20,}'),re.compile(r'postgres(?:ql)?://[^\s/]+:[^\s/@]+@')]
failures=[];sizes=[]
for name in files:
    file=root/name
    if not file.is_file():continue
    size=file.stat().st_size;sizes.append((size,name))
    if private.search(name) and file.name!='.env.example':failures.append((name,'private path'))
    if size>=100*1024*1024:failures.append((name,'exceeds GitHub per-file limit'))
    if file.suffix.lower() in ('.png','.jpg','.jpeg','.mp4','.ttf','.ico'):continue
    text=file.read_text(encoding='utf-8-sig')
    if any(secret in text for secret in secrets) or any(p.search(text) for p in patterns):failures.append((name,'possible credential'))
print('Publish candidates:',len(sizes),'files;',round(sum(n for n,p in sizes)/1000000,2),'MB')
print('Largest intentional assets:',[(p,round(n/1000000,2)) for n,p in sorted(sizes,reverse=True)[:5]])
print('Credential/private-file findings:',len(failures))
for name,reason in failures:print(reason+': '+name)
raise SystemExit(bool(failures))
