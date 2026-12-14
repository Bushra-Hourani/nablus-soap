"""Recover the app-owned local runtime after shutdown; never download models here."""
from __future__ import annotations
import asyncio
import os
from pathlib import Path
import subprocess
import httpx

_start_lock=asyncio.Lock()

async def ensure_runtime(base_url: str) -> bool:
    async def healthy():
        try:
            async with httpx.AsyncClient(timeout=2,trust_env=False) as client:
                response=await client.get(base_url+'/api/version')
                return response.is_success
        except httpx.HTTPError:return False
    if await healthy():return True
    # Only manage this application's own Windows runtime on its fixed loopback port.
    if os.name!='nt' or base_url not in ('http://127.0.0.1:11434','http://localhost:11434'):return False
    root=Path(os.environ.get('LOCALAPPDATA',''))/'NablusSoapAI'
    exe=root/'runtime'/'ollama.exe'
    if not exe.is_file() or not (root/'models').is_dir():return False
    async with _start_lock:
        if await healthy():return True
        env={**os.environ,'OLLAMA_HOST':'127.0.0.1:11434','OLLAMA_MODELS':str(root/'models'),'OLLAMA_NO_CLOUD':'1','OLLAMA_NUM_PARALLEL':'1','OLLAMA_MAX_LOADED_MODELS':'1','OLLAMA_CONTEXT_LENGTH':'4096','OLLAMA_KEEP_ALIVE':'30m','CUDA_VISIBLE_DEVICES':'-1','OLLAMA_VULKAN':'0'}
        logs=Path(__file__).resolve().parent.parent/'.tools';logs.mkdir(exist_ok=True)
        with (logs/'ollama-recovery.log').open('ab') as log:
            subprocess.Popen([str(exe),'serve'],cwd=root,env=env,stdout=log,stderr=log,creationflags=subprocess.CREATE_NO_WINDOW)
        for _ in range(24):
            await asyncio.sleep(.4)
            if await healthy():return True
    return False
