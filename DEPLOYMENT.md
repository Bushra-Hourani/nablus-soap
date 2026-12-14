# Free Render deployment

This repository runs the exported Expo website and FastAPI API in **one free Render Docker web service**. They share an HTTPS origin, so API calls, images, video, subtitles and QR links need no localhost URL or separate frontend server. PostgreSQL persists company settings, designs, reviews, points, reward ledger and admin sessions outside Render's temporary filesystem.

The local assistant remains Ollama/Qwen. Production uses the approved bilingual knowledge base, retrieval, citations and follow-up context, with no model server or paid API. It is labeled as source retrieval, not LLM generation. Unknown facts are acknowledged. Gift and admin tools retain their existing rules-based fallback. Do not set any AI API key for this deployment.

## 1. Create the free database

1. In [Neon](https://console.neon.tech/), create a project on the **Free** plan. Choose a Europe/Frankfurt region if available, close to the Render service.
2. Use its `neondb` database and copy the PostgreSQL connection string from **Connect**. Retain the provided `sslmode=require` and other connection parameters. A pooled connection string is suitable for this app's short transactions.
3. Keep this connection string private. It contains a database password. Put it only in Render's `DATABASE_URL` secret and, temporarily, the local migration prompt below. Never place it in an `EXPO_PUBLIC_` setting, GitHub file, screenshot or chat.

Render's free PostgreSQL expires after 30 days; this configuration deliberately creates **no Render database and no paid disk**. Neon has its own free storage, compute and transfer quotas; check the current [Neon free plan](https://neon.com/docs/introduction/plans).

## 2. Preserve the existing local data before the first public visit

If you want your laptop's current admin settings, designs and points on the live site, run this **before opening the deployed website**. Stop editing/saving in the local app during the final import. The existing SQLite database is not modified. Backups contain private visitor session tokens and must remain private.

From the project folder on Windows:

```powershell
.\.venv\Scripts\python.exe -m pip install -r backend/requirements.txt
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/migrate-to-neon.ps1
```

Paste the Neon connection string into the hidden prompt. The script first creates and checks a private SQLite backup in `.tools/deployment-backups/`, then imports it into the empty database. It retains visitor identifiers, rewards and saved creations, including legacy designs. PostgreSQL seeds its schema automatically. The import refuses any target containing application records or customized settings, rather than overwriting data. Repeating an import into a used site is intentionally blocked.

For backup only:

```powershell
.\.venv\Scripts\python.exe -m backend.deploy_db
```

Anonymous visitor sessions are stored per website origin in the browser. Moving from `localhost` to `onrender.com` creates a new browser session even when all database records are retained. Admin totals and existing records remain in PostgreSQL; the app does not implement cross-domain account recovery. Keep the local database and private backup. Do not publicly export session tokens to work around this.

## 3. Deploy the GitHub repository

Repository: [Bushra-Hourani/nablus-soap](https://github.com/Bushra-Hourani/nablus-soap).

Recommended: open [Deploy this repository to Render](https://render.com/deploy?repo=https://github.com/Bushra-Hourani/nablus-soap), connect that repository, select branch `main`, and use the included `render.yaml`. Render prompts for `DATABASE_URL`. The Blueprint creates a free service and generates a strong `ADMIN_PASSWORD`; retrieve that password privately from the service's Environment page for admin login.

If configuring a Web Service manually, use these exact settings:

| Setting | Value |
| --- | --- |
| Repository | `https://github.com/Bushra-Hourani/nablus-soap.git` |
| Branch | `main` |
| Name | `nablus-soap` (or another available name) |
| Region | Frankfurt |
| Runtime / Language | Docker |
| Root directory | Leave empty (repository root) |
| Dockerfile path | `./Dockerfile` |
| Docker context | `.` |
| Instance type | **Free** |
| Docker command override | Leave empty |
| Health check path | `/api/health` |
| Auto deploy | On commit to `main` |
| Build / Start commands | Provided by Dockerfile; leave dashboard overrides empty |
| Persistent disk | None |

Environment variables:

| Variable | Value |
| --- | --- |
| `DATABASE_URL` | Private Neon PostgreSQL connection string, with SSL enabled |
| `ADMIN_PASSWORD` | Blueprint-generated secret, or a unique random password of at least 12 characters |
| `SOAP_ENV` | `production` |
| `SOAP_CHAT_PROVIDER` | `knowledge` |
| `SOAP_WEB_DIST` | `/app/dist` |
| `AI_API_KEY` | Empty |
| `ALLOWED_ORIGINS` | Leave unset; browser/API use the same origin |
| `PORT` | Render supplies it automatically; do not override |

Do not copy `backend/.env` into Render. Do not set `OLLAMA_BASE_URL`, Gemini keys, or `EXPO_PUBLIC_API_URL=http://localhost:8000`. The Docker frontend build sets `EXPO_PUBLIC_API_URL=same-origin` and disables reading local `.env` files. No public site URL is required for the web build; it uses the actual browser origin, including a future custom domain.

Render's Docker start command is:

```sh
uvicorn backend.main:app --host 0.0.0.0 --port ${PORT:-10000} --workers 1 --no-server-header
```

The Dockerfile uses Node 22 for the frontend build and Python 3.13 for the API, installs pinned backend dependencies, and runs the service as an unprivileged user. Production refuses to start with an absent PostgreSQL URL, weak admin password, missing frontend export, or a chat provider other than the free knowledge mode.

## 4. Verify the live service

Use the actual URL Render assigns; the name may be suffixed if already taken:

1. Open `https://<your-service>.onrender.com/api/health`: expect `status: ok`, `database: postgresql`.
2. Open `/api/ai/assistant/status`: expect `provider: knowledge`, `state: ready`, `generation: false`.
3. Open the homepage in a fresh browser profile: the original cinematic MP4 autoplays muted, with English captions and sound/skip controls. It shows once per browser origin after a deliberate skip/completion. History always offers replay.
4. Test Arabic and English, product photographs and the silent product film, flavor selection (1–3), seven-stage workshop, one-press stamping/placement, saving, gift design and rewards.
5. Log in using the generated admin password. Confirm catalog, saved settings, reward totals and moderation work. Anonymous admin requests must return 401.
6. Ask: `كيف بكسب نقاط؟ وهل نقاط الصنعة نفس نقاط المكافآت؟`. The answer should cite both earning rules and the separate craft-score explanation, without a model-loading message.
7. Save, restart the Render service, and verify the same visitor's balance/designs and admin settings still exist. PostgreSQL survives service restarts.

Free Render services sleep after inactivity and may take roughly a minute to wake. The database can also sleep. This affects the first API request, even though production chat does not wait for Qwen. The 55.5 MB original intro is preserved and uses HTTP byte ranges; each full playback still consumes transfer allowance. Included bandwidth and free database quotas are finite. See [Render free service limits](https://render.com/docs/free). No paid plan, disk or model service is configured here.

## Reproducible verification

```powershell
npm ci
npm run typecheck
npm run build:render
.\.venv\Scripts\python.exe -m unittest backend.test_api backend.test_ai_studio backend.test_soap_rag backend.test_deployment -q
node scripts/sync-intro-subtitles.cjs --check
```

For maintainers with a disposable **local** PostgreSQL instance, set `TEST_DATABASE_URL` and run `scripts/test-postgres.py` (39 API/AI tests) and `scripts/test-production.py` (private migration, real production server, static assets, video ranges and browser smoke test). They create/drop isolated random schemas and reject remote databases. The browser check uses Chrome on Windows; optionally set `CHROME_PATH`.

The production export and equivalent FastAPI/PostgreSQL runtime are verified locally. A Docker engine is not installed on the development laptop, so a local container-image build is not claimed. Render's first Docker build and live HTTPS checks must still succeed in the connected Render account. If the first build fails, use its build logs; never post environment secrets.

Verified on 2026-12-14: TypeScript and production export; 73 existing backend tests, 4 deployment tests (including 24 diverse bilingual questions), 39 PostgreSQL API/AI tests; import of a private SQLite backup with repeat-import protection; all 53 exported files, original MP4 checksum, byte ranges and 12 subtitle cues; desktop/mobile production browser checks with same-origin requests and no JavaScript exceptions. The compound Arabic points question completed in 0.139 seconds on the local production test server; this is not a promise about Render cold-start latency.

`.gitignore` and `.dockerignore` exclude environment secrets, SQLite data, backups, browser profiles, model binaries, local tools, dependencies, logs and generated builds. Only application code and intentional media assets belong in GitHub. The original MP4 is under GitHub's 100 MiB per-file limit, so it is committed directly, without Git LFS or external media credentials.
