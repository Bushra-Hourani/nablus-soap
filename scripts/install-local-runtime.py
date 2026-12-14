from pathlib import Path
import hashlib,json,os,time,zipfile
import httpx
root=Path(os.environ['LOCALAPPDATA'])/'NablusSoapAI'
root.mkdir(parents=True,exist_ok=True)
archive=root/'ollama-windows-amd64.zip'
release='https://api.github.com/repos/ollama/ollama/releases/latest'
with httpx.Client(follow_redirects=True,timeout=60) as client:
    meta=client.get(release);meta.raise_for_status();data=meta.json()
    asset=next(a for a in data['assets'] if a['name']=='ollama-windows-amd64.zip')
    expected=asset.get('digest','');total=asset['size']
    if not archive.exists() or archive.stat().st_size!=total:
        partial=archive.with_suffix('.zip.part');offset=partial.stat().st_size if partial.exists() else 0
        headers={'Range':f'bytes={offset}-'} if offset else {}
        with client.stream('GET',asset['browser_download_url'],headers=headers) as response:
            response.raise_for_status()
            if offset and response.status_code!=206:offset=0
            downloaded=offset;last=time.monotonic()
            with partial.open('ab' if offset else 'wb') as output:
                for chunk in response.iter_bytes(1024*1024):
                    output.write(chunk);downloaded+=len(chunk)
                    if time.monotonic()-last>15:
                        print(json.dumps({'runtime_download_mb':downloaded//1048576,'total_mb':total//1048576}),flush=True);last=time.monotonic()
        if partial.stat().st_size!=total:raise RuntimeError('Incomplete runtime download')
        partial.replace(archive)
    if expected.startswith('sha256:'):
        digest=hashlib.file_digest(archive.open('rb'),'sha256').hexdigest()
        if digest!=expected.split(':',1)[1]:raise RuntimeError('Runtime checksum mismatch')
        print('Official runtime SHA-256 verified.',flush=True)
    destination=root/'runtime';destination.mkdir(exist_ok=True)
    with zipfile.ZipFile(archive) as z:
        # Install only within this app-owned directory; reject escaping archive paths.
        for item in z.infolist():
            target=(destination/item.filename).resolve()
            if not target.is_relative_to(destination.resolve()):raise RuntimeError('Unsafe archive path')
        z.extractall(destination)
    (root/'runtime-version.json').write_text(json.dumps({'version':data['tag_name'],'sha256':expected}),encoding='utf-8')
    print(json.dumps({'runtime_ready':True,'version':data['tag_name'],'executable':str(destination/'ollama.exe')}),flush=True)
