"""Serve the exported frontend, including byte ranges for the original MP4."""
import mimetypes
import re
from pathlib import Path
from starlette.responses import FileResponse
from starlette.staticfiles import StaticFiles

mimetypes.add_type('text/vtt','.vtt')
mimetypes.add_type('video/mp4','.mp4')

class WebsiteFiles(StaticFiles):
    async def get_response(self,path,scope):
        if path=='api' or path.startswith('api/'):
            from starlette.exceptions import HTTPException
            raise HTTPException(status_code=404)
        response=await super().get_response(path,scope)
        name=Path(path).name
        response.headers['Cache-Control']='public, max-age=31536000, immutable' if re.search(r'[.-][a-f0-9]{32}[.-]',name) else 'no-cache'
        response.headers['X-Content-Type-Options']='nosniff'
        return response

def attach_website(app,directory):
    root=Path(directory).resolve()
    if not (root/'index.html').is_file():raise RuntimeError('Frontend export is missing index.html.')
    app.router.routes[:]=[r for r in app.router.routes if not (getattr(r,'path',None)=='/' and getattr(r,'name',None)=='root')]
    @app.get('/',include_in_schema=False)
    def website_home():
        return FileResponse(root/'index.html',headers={'Cache-Control':'no-cache','X-Content-Type-Options':'nosniff'})
    app.mount('/',WebsiteFiles(directory=root,html=True),name='website')
