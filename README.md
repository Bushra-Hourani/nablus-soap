# Nablus Soap Studio — نابلس

**Deployment:** [Free Render + external PostgreSQL instructions](DEPLOYMENT.md). The included `render.yaml` and `Dockerfile` serve the website and API together. Production uses knowledge-base retrieval without paid APIs; development retains local Qwen. Database backups and migration are documented there.

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/Bushra-Hourani/nablus-soap)

نموذج تفاعلي للويب والموبايل مبني بـ **Expo / React Native / TypeScript**، مع خادم **Python / FastAPI** وقاعدة **SQLite**. الصور الأصلية مأخوذة من ملفات المصنع التي أرسلها صاحب المشروع.

## التشغيل السريع

داخل هذا المجلد على Windows:

```powershell
npm install
py -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r backend/requirements.txt
npm run dev
```

إذا كانت الاعتماديات مثبتة، يكفي `npm run dev`. عند عدم توفر اتصال خارجي استخدم `npm run dev -- -Offline`.

- الموقع: http://localhost:8081
- توثيق API: http://localhost:8000/docs
- الإدارة: أيقونة الشبكة أعلى الموقع.
- في أول تشغيل يُنشئ السكربت `backend/.env` بكلمة مرور عشوائية. افتح الملف محلياً واستخدم قيمة `ADMIN_PASSWORD` لتسجيل الدخول. لا يُطبع السر في السجل، وملف `.env` مستثنى من Git.
- السكربت يشغّل API في الخلفية ويوقفه عند إنهاء جلسة التطوير. السجلات في `backend/data/api.log` و`backend/data/api-error.log`.

لتجربة الواجهة وحدها دون Python: `npm run web`. عند عدم ضبط `EXPO_PUBLIC_API_URL` يظهر وضع **العرض المحلي**؛ الحفظ والإدارة فيه خاصان بالمتصفح وليسا إدارة منشورة للشركة.

## ما يعمل الآن

- صفحة رئيسية وصور مصنع محلية، مجموعة الأصناف الـ19، بحث وتصنيف وصفحات منتج.
- رابط مثل `/?product=lavender&campaign=factory` يفتح المنتج مباشرة. رموز QR تُولّد محلياً من الرابط الفعلي داخل الإدارة؛ لا ترسل الصور أو الروابط لخدمة QR خارجية.
- لعبة من سبع مراحل: مكونات، خلط، صب وتسوية، تقطيع وختم، تجفيف، تغليف، نتيجة. ضغطة واحدة تختم جميع القطع، وضغطة ترتّب برج التجفيف. تعرض رسومات توضيحية وليست وصفة إنتاج.
- اختيار حتى ثلاثة مكونات، الشكل واللون والختم والتغليف، حفظ تصميم، تصدير بطاقة SVG على الويب، ومشاركة تفاصيل التصميم.
- مكتبة تصاميم ونقاط ومكافأة تجريبية. الخادم يمنع تكرار نقاط حفظ نفس التصميم أو تقييم نفس المنتج أو استبدال المكافأة مرتين.
- إدارة محمية بكلمة مرور وجلسات تنتهي بعد 8 ساعات: إضافة/تعديل/إخفاء المنتجات، تحديد المختارات، وصف المنتج ولون التصوّر، الحملات والروابط، مراجعة التعليقات، وتعديل محتوى الصفحة والحكاية وقواعد المكافآت وتفعيل المساعد.
- تحليلات لآخر سبعة أيام من الأحداث المسجّلة، تفضيلات المكونات من التصاميم التي وافق أصحابها على التحليل، تقييمات، تعثر مراحل اللعبة، وتصدير CSV. لا توجد أرقام تسويق مُختلقة.
- موافقة اختيارية على التحليلات. يستطيع المستخدم الحفظ دون الموافقة، وإيقاف التحليلات لاحقاً من المكافآت؛ يسحب الخادم أحداثه ويستبعد تصاميمه من التحليل.
- حفظ محلي على المتصفح، وعلى Android/iOS باستخدام `expo-file-system`. عند ربط الخادم تُحفظ البيانات في SQLite، ويستمر رمز جلسة الزائر على نفس الجهاز. تسجيل الدخول بحساب لاسترجاعها بين أجهزة مختلفة غير مضاف.
- تسع لغات للقوائم الأساسية وأسماء المنتجات وأزرار الرحلة: العربية، الإنجليزية، الهولندية، الألمانية، الصينية، الكورية، الإسبانية، الإندونيسية والملايوية. بعض الشروحات الجديدة والمحتوى الإداري متوفر بالعربية والإنجليزية مع fallback إنجليزي؛ تحتاج الترجمة الشاملة مراجعة قبل الإطلاق.

## تفعيل وكيل AI

للتطوير المحلي، اضبط **الخادم فقط** في `backend/.env`:

```dotenv
SOAP_CHAT_PROVIDER=ollama
OLLAMA_BASE_URL=http://127.0.0.1:11434
OLLAMA_MODEL=qwen3:4b-instruct
```

شغّل `scripts/start-local-ai.ps1` وأعد تشغيل خدمة Python. لا يحتاج Qwen إلى مفتاح API أو حساب مدفوع. لا توضع الأسرار في متغيرات `EXPO_PUBLIC_`.

يسترجع المساعد مصادر الموقع ثم يصوغ النموذج المحلي إجابة عن أسئلة الصابون بالعربية والإنجليزية مع سياق المتابعة. في نشر Render المجاني يُضبط `SOAP_CHAT_PROVIDER=knowledge`: إجابات من المصادر المعتمدة مع مراجع، دون تشغيل نموذج أو استعمال API مدفوع. يوضح المساعد متى لا تتوفر المعلومة ويرفض الأسئلة الخارجة عن موضوع الصابون. التوصيات وتحليل التعليقات وأدوات تصميم الهدية تحتفظ بالبديل القواعدي الموسوم بوضوح.

**توليد صور بالذكاء الاصطناعي غير موصول.** معاينة الورشة وبطاقات SVG رسومات برمجية تتبع اختيارات المستخدم. لا يتم الادعاء بأنها صور مولّدة بنموذج أو منتج قابل للتصنيع. تقرير المشروع يحتوي خطة دمج توليد الصور والمزيد من أفكار AI.

## التجربة من الهاتف

`npm start` يفتح تجربة Expo. للاستخدام المتصل من هاتف فعلي، شغّل الخادم على الشبكة المحلية:

```powershell
.\.venv\Scripts\python.exe -m uvicorn backend.main:app --host 0.0.0.0 --port 8000 --env-file backend/.env
```

وفي طرفية أخرى، استبدل العنوان بعنوان الكمبيوتر المحلي:

```powershell
$env:EXPO_PUBLIC_API_URL = 'http://192.168.1.10:8000'
$env:EXPO_PUBLIC_SITE_URL = 'http://192.168.1.10:8081'
npm start
```

للويب من الهاتف، أضف أصل الموقع المحلي إلى `ALLOWED_ORIGINS` في إعداد الخادم. استخدم نفس عنوان الشبكة في مولّد QR. `localhost` داخل الهاتف يشير إلى الهاتف نفسه. لتصدير SVG في التطبيق الأصلي تُستخدم مشاركة النص؛ تنزيل الملف متاح على الويب.

## الفحوص والبناء

```powershell
npm run typecheck
npm run test:api
npm run test:browser
npm run build:web
npm run build:all
```

اختبارات المتصفح تستخدم Chrome المثبت على Windows عبر DevTools Protocol، ولا تتطلب حساباً أو حزمة Playwright. شغّلها مع معاينة الواجهة في وضع العرض المحلي. لفحص النسخة المتصلة: `node scripts/browser-check.cjs --connected` بعد `npm run dev`؛ يقرأ الاختبار سر الإدارة من الملف المحلي دون طباعته. لقطات الفحص في `artifacts/`. بيانات الاختبارات مؤقتة ومفصولة عن بيانات التطبيق في اختبارات API. فحص المتصفح المتصل ينشئ تفاعلات اختبار فعلية في قاعدة التطوير.

`build:web` ينتج `dist/`، و`build:all` ينتج `dist-all/` بحزم الويب وAndroid وiOS. نجاح الحزم لا يعادل اختباراً على جهاز أصلي أو إنشاء ملفات المتاجر APK/IPA. اضبط `EXPO_PUBLIC_API_URL` قبل بناء نسخة متصلة لأنه يدخل حزمة Expo وقت البناء.

## حدود الإصدار والتطوير التالي

هذا إصدار مناسب لعرض الفريق وتجربة الفكرة محلياً. لا يتضمن دفعاً أو شحناً أو حسابات عميل متعددة الأجهزة أو صلاحيات موظفين متعددة أو رفع صور جديدة من الإدارة. صور الأصناف المتوفرة مرتبطة بأصول المصنع في `src/catalog.ts`، وباقي الأصناف تُعرض كتصوّرات رقمية موسومة. كود المكافأة توضيحي ويحتاج اعتماد الشركة وربط نظام البيع ليصبح خصماً فعلياً.

قبل النشر العام: ضبط HTTPS والنطاق وCORS، نسخ قاعدة البيانات احتياطياً، إدارة أسرار فعلية، حدود استخدام AI على مستوى الشبكة/الحساب، صلاحيات الشركة وسياسة الاحتفاظ بالبيانات، تدقيق الترجمات ومعلومات المنتجات. النموذج لا يقدّم تشخيصاً للبشرة أو ادعاءات علاجية.

التصور التسويقي والإضافات القادمة: [PROJECT_REPORT.md](PROJECT_REPORT.md).

مراجع التنفيذ: [Expo للويب](https://docs.expo.dev/workflow/web/)، [CORS في FastAPI](https://fastapi.tiangolo.com/tutorial/cors/).

## Story and company dashboard update

The redesigned **Our story** section uses the company introduction from the supplied buyer-behavior report. It includes a bounded photo layout, three company chapters, a six-step interactive craft explorer, the company's product formats, and a workshop invitation. The headline, introduction and invitation can be edited in **Content & rewards**. Changes preserve existing content and database records; new settings receive defaults when an older database is opened.

The dashboard now includes 7-day, 30-day and all-available date filters; three-series activity charts; ingredient, wrapping and shape preferences; recorded campaign attribution for new designs; a project target; product search and ordering; save/discard feedback; and change history. Historical designs without campaign metadata are not assigned to campaigns.

### What to enter at company login

Open `backend/.env` locally. Copy the **value after `ADMIN_PASSWORD=`**, without the variable name, into **Admin password**, then click **Sign in**. There is no username. The update preserves the existing password. The login form supports Enter, show/hide password, and inline errors.

### What to enter after login

| Section | What the team enters |
|---|---|
| Project & research | One focus product, target audience, one marketing challenge, actual evidence with sample size/source/date, a success metric and a proposed target |
| Research deliverables | Manually reported numbers of interviews, testers, videos, carousels, stories and interactive stories; start at zero and update only from completed work |
| Products | Approved Arabic/English name and description, preview color, category, visibility, featured state and display order |
| Campaigns & QR | A campaign name, the product it points to, and a reachable public/LAN site address; save the campaign before using its QR |
| Content & rewards | Homepage copy, company-story copy, point rules, prototype reward code and assistant availability |

Research fields are authenticated company data and are excluded from `/api/config`. They are not published to customers. Keep research notes anonymous. The report says the final focus product and audience are still pending, so the update does not invent either.

Additional checks: `node scripts/test-analytics.cjs` and `node scripts/browser-experience-check.cjs --connected`. The browser check verifies story image bounds, the interactive story, dashboard date filters, project drafts across tabs, discard behavior, product search/reordering, login and mobile layouts. It discards project/product test drafts rather than publishing them.

## Shape preview and company-film support

The mold responds immediately to Rounded, Square and Round, both before and after pouring. `src/soapGeometry.ts` defines shared dimensions for the mold, cut/curing bars, the finished design and SVG export. Square uses equal sides, and Round is a circle rather than an oval. Regression checks: `node scripts/test-shapes.cjs` and `node scripts/browser-shape-check.cjs --connected`.

Our story now uses a different original photograph from Discover. Its media card supports an embedded video through Expo Video. In **Content & rewards → Company introduction video**, an administrator can enter a direct HTTP(S) MP4 URL. Empty settings use a bundled export when one has actually been provided; otherwise only the photograph appears. Unsafe schemes and URLs with embedded credentials are rejected.

The requested AI film has a prepared 20-second brief and narration in `assets/story/company-film-brief.md`. Rendering requires an authenticated invideo connection. At this update no film has been generated and no generation credits have been spent. `src/companyFilmMedia.ts` intentionally has no bundled video source until a real exported file is available.

## Customer product matching and company command center

Open **Find your match** in the website navigation. This section ranks available blends using stated favorites, ingredient families and literal ingredient mentions, explains each match, and respects ingredient exclusions. This is catalog matching, not a trained recommendation model or a complete-formula allergy check.

**Make your soap** is a seven-stage interactive Nabulsi factory simulation. Choose one to three varieties (tap again to remove, with a visible selection counter); drag every chosen ingredient into a basket and copper bowl; stir five complete circles; hold to pour and release inside the target fill zone; smooth the surface; trace three cutting guides, then tap any bar once to apply the chosen stamp to all six bars; tap the source bar once to arrange every remaining piece in the drying tower, then wait for the educational drying time; fold and customize packaging; then save, share or download the finished soap. Wrong ingredients and unsupported tower placements return with feedback. Optional sound, hints, pause, current-stage retry and local progress restoration are included. Opening the game always shows variety selection first, including when a previous run exists. A separate Continue button restores that run; editing a draft selection does not erase previous progress. The chosen blend (including its olive-oil base), stamp, package style, color, pattern, label, ribbon and name persist into the final preview, saved library and SVG download. Craft points and the Master Soap Maker badge are separate from idempotent reward points. No AI service or login is required. The separate gift designer remains independent.

Permitted simulation events use the existing consent-protected database: chosen varieties, ingredient collections, stamp and packaging choices, stage completions with active durations, resume/retry, completion/abandonment and awarded rewards. The company overview has factory insights with actual counts and times, and latest choices per run. Personal names and stamp text are excluded from these activity events.

After company sign-in, open **AI command center**:

- **Decision copilot:** a working interpretation and next actions alongside actual 7/30-day UTC evidence, including QR scans, workshop starts, consenting saved designs and reviews.
- **Campaign lab:** two hooks, draft captions, an objective-specific CTA, a proposed A/B test, and a 13-slot production plan (5 videos, 2 carousels, 6 stories including 3 interactive stories). No media is rendered and nothing is published.
- **Feedback lens:** Arabic/English keyword topic counts, review sample size and rating, plus a draft acknowledgement and follow-up actions. Original review text is not sent to the provider. Topic counts may overlap and are not validated sentiment analysis.

The design and company draft endpoints support an OpenAI-compatible chat-completions provider through the existing server-only `AI_API_KEY`, `AI_BASE_URL` and `AI_MODEL` settings in `backend/.env`. Restart the API after changing them. With no key, provider errors, malformed JSON, invalid colors or out-of-catalog design choices, the server returns explicitly labeled **local rules** drafts. Local rules use the selected controls and templates; interpreting free-text creative requests requires the model. A configured key alone does not establish that a live provider call has succeeded.

The model receives approved catalog/story content, selected ingredients, the user's submitted direction, or private company aggregate figures/project context. Do not enter personal information in free-text directions. Structured output is validated with Pydantic; generated copy still requires team review. Model calls use a timeout and per-session request limit. Admin endpoints require the existing admin session. Customer tools honor the assistant-enabled switch. An operational log records tool/mode/time, without storing prompts or visitor identifiers. These tools do not change configuration, prices, offers or campaigns.

Relevant modules: `src/CustomerAI.tsx`, `src/AdminAI.tsx`, `backend/ai_studio.py`. Run `npm run test:api` for API tests and `npm run test:ai-browser` with the connected local development server for customer matching, creative-to-mold transfer, private dashboard tools and responsive Arabic/English layouts. Browser tests create operational log entries and ordinary workshop-start events only when consent allows them.

## Customer dashboard redesign / December 2026

The customer homepage now has an original olive-oil and soap art scene inspired by the supplied Honey Crock Story reference: large product composition, warm ivory, olive/ochre accents and editorial typography. The static hero illustration was generated with the built-in image generation tool and lives in `assets/experience/olive-atelier-hero.png`. It is labeled as an AI-generated art concept. Factory collection photographs remain the original images. No external template code was copied.

**AI guide** is a persistent bottom-corner launcher across customer screens, outside the scroll container. In Arabic it moves to the left; on phones it sits above the bottom navigation. The anchored conversation supports quick questions, the existing server assistant, a shortcut to the separate gift designer, keyboard focus, Escape dismissal and focus restoration. It respects the company assistant-enabled setting and does not appear in the company workspace.

**Gift designer** uses the existing design endpoint. With a configured provider it interprets the customer's description into a structured design. Local mode uses named ingredients (including common lavender spellings), mood presets, known color and shape terms, and recipient words. The screen labels the actual result mode. Gift title, dedication and palette are validated and stored with the saved design, so both the library and SVG export preserve the full presentation after reload. This is a digital visual design, not a manufacturing formula or a purchase order.

The atelier passport shows the current visitor's actual saved-design count, points, latest design and reward progress; it is not a public community statistic. Craft chapters are interactive. Custom company homepage headlines/descriptions are retained, and additional-language hero copy uses the existing translations. Floating art uses a gentle animation that stops when reduced motion is requested.

Run `npm run test:customer` against the connected development server to check the launcher on entry/scroll, guide responses, keyboard dismissal, personalized card download, transfer into the mold, craft chapters, Arabic phone layout and reduced motion. `npm run test:ai-browser` covers existing recommendation and private company AI tools. Chrome test sessions use their own browser profile and do not operate the user's browser.

## Collection spacing and original hero scene

The catalog grid uses fixed vertical row gaps and separate horizontal percentage gaps. Product captions stay in normal layout flow, wrap naturally, and reserve space before the footer. The saved-design grid uses the same spacing correction. The footer includes bottom clearance for the floating guide.

Collection cards reveal softly as they enter the viewport and lift the image by 4px on hover or keyboard focus. Captions remain stationary. Reduced-motion settings disable both effects.

The pouring-animation experiments have been reverted at the user's request. The customer hero displays the complete original `olive-atelier-hero.png`, with its previous gentle whole-image float. There are no liquid masks, empty-bottle plates, draining effects or pour controls in the rendered scene. Reduced motion keeps the original artwork still. Experimental pour modules/assets are unreferenced by the active scene and are not part of the customer flow.

### Factory simulation verification

`npm run test:game` checks the gesture engine through the full journey, including rejected wrong ingredients, click-versus-circle detection, pour target, cut tracing, individual stamps, supported tower positions, physical folds, choice persistence and current-stage retry. `npm run test:game-browser` uses actual Chrome mouse and emulated touch input for both complete journeys, reload persistence, personalized packaging, save and recorded analytics. It redirects API calls to a separate QA API at port 8001 with `SOAP_DB_PATH=.tools/factory-qa.sqlite`, never the customer database. Start that API with an isolated test password `factory-qa-only-password` and allow localhost:8081. Screenshots are in `artifacts/factory-*.png`.

The browser surface uses the supported bubbling Pointer Events from React Native Web. Capture-suffixed pointer handlers are filtered by that library and must not be used. Native builds use PanResponder.


### Illustrated factory update

The playable scene uses original layered SVG illustrations informed by the supplied visual references: separate ceramic ingredient dishes, a copper bowl with liquid swirls and a visibly draining level, a terracotta mold and pour stream, a slab that separates after each traced cut, and a curing room with soap towers. Packaging has distinct original, traditional, modern and premium treatments, live color/pattern/label/ribbon controls and a botanical gift sprig. No reference screenshots are used as game controls or copied as assets.

Object drops ease into place or return gently on mistakes; reduced-motion mode keeps the same gameplay. Pause/retry uses a separate accessible modal so the interaction surface cannot cover its buttons. Retry also handles a paused celebration without leaving a completed flag that blocks advancement. The final reveal, saved library and browser SVG download use the same layered product artwork, preserving the chosen variety, stamp and wrapping.

The full game browser check covers mouse and mobile touch journeys, actual circular stirring, target-zone pouring, cut tracing, stamps, supported stacking, physical wrapping, pause/retry, reload persistence, Arabic RTL, reduced motion, idempotent rewards and downloadable valid SVG. Analytics checks use the separate QA database.


Horizontal cutting supports either direction and a direct grab on the cutting guide. Visible endpoint markers indicate where to start; the knife tip follows the actual cutting contact. Brief pointer drift pauses tracing until the player returns to the guide. A tap or partial stroke cannot finish a cut. Existing completed cuts remain intact. Run `npm run test:cutting` for direction/coverage regressions, and `npm run test:cutting-browser` for mouse/touch plus Arabic/English checks. The browser check uses a separate profile, QA-only API requests, explicit production-API blocking and disabled analytics.


The company overview defaults to the current seven-stage factory: saved craft metadata supplies selected varieties (excluding the automatic olive base), packaging styles, stamps and craft scores. Earlier shape-based designs and gift designs remain in an expandable archive. Repeated stage events are counted once per game. Changing the reporting period also filters factory insights.

Reward settings are earning rates, not balances. The administration overview and Content & rewards tab show actual aggregate outstanding balances and redemptions, independently of preference analytics consent. A transactional reward ledger records each future save, review and redemption once. On upgrading, existing balances are carried forward once without changing any visitor balance or redeemed flag. Historical lifetime earnings/spend are not reconstructed using current settings. Craft points remain separate from spendable rewards. The dashboard refreshes every 30 seconds while no draft settings or product edit is open.


## General soap assistant with site RAG

The guide uses the local model for general soap questions, including questions that have no matching FAQ. It can discuss chemistry, ingredients, soap types, storage and use, while declining unrelated questions. BM25 retrieves public site references for the current game, catalog and reward rules; an attributed bilingual soap handbook provides additional scientific and practical references. Missing company prices, formulas or suitability evidence are stated explicitly. These limits do not prevent answers to general soap questions.

Configuration in **backend/.env** uses `SOAP_CHAT_PROVIDER=ollama`, `OLLAMA_BASE_URL=http://127.0.0.1:11434` and `OLLAMA_MODEL=qwen3:4b-instruct`. This Apache-2.0 instruction model has a roughly 2.5GB download and uses several GB of RAM. `scripts/setup-local-ai.ps1` downloads the official portable runtime and configured model once to `%LOCALAPPDATA%\NablusSoapAI`. `npm run dev` starts the runtime, warms the configured model, then starts the application. No API subscription or key is needed in local mode. CPU inference is used on this laptop; answers can take tens of seconds and cold startup can take longer. The web build uses one worker to leave more memory available.

After a shutdown or sleep, the backend can restart only this application's installed local runtime on loopback and let it reload its model. It does not download models during chat. A model remains loaded for 30 minutes after use. Status distinguishes downloaded weights from an actually loaded model and reports a sanitized last-error category. Website and backend launchers take the same model name from the local configuration.

For strongly matched public game/reward questions, the chat immediately shows documented source information while Qwen composes its summary. Other questions receive a preparation acknowledgement, then the actual model answer. These source previews are explicitly identified and are retained if generation or transport fails. It does not pass off an unrelated source excerpt or an unavailable model as a completed answer. Requests start generation even when retrieval finds no evidence. General model knowledge and source-backed site answers have separate labels; unused or invented source references are not shown. The next question reconnects an old tab if the API was unavailable at its initial boot. The chat protocol is versioned: tabs from before this upgrade get a clear one-time reload notice instead of an unhandled pending reply. Frontend and backend deadlines remain bounded, including when fetch ignores abort. Model requests are serialized to avoid running several large models on this laptop.

Dependent follow-ups use up to six previous turns of at most 300 characters each, plus a short subject anchor. Self-contained new questions omit unrelated conversation history from the model prompt. Recent user subjects also inform retrieval for elliptical follow-ups in English or Palestinian Arabic; assistant-generated claims are never indexed as evidence. Recommendations receive the active catalog and gifts receive customization references. Normal questions, including questions about unavailable company details, are composed by Qwen rather than a predefined FAQ response. Public retrieval excludes visitor balances, saved designs, reviews, private research and credentials. Unknown answers and provider failures have different response modes. Obvious unrelated or instruction-changing requests are rejected before generation; the model classifies less obvious questions. Incoming history and documents are untrusted data. No model can guarantee every possible answer is complete or correct; the guide must acknowledge uncertainty and must not invent company facts or personal medical suitability.

Customer chat is local-only: cloud provider settings are disabled and saved Gemini keys are never read or transmitted. A non-local provider setting returns a configuration failure rather than calling a paid API. Gift/marketing tools retain their separate optional `AI_*` configuration, which is blank in the local setup. Never put secrets in EXPO_PUBLIC variables or commit backend/.env.

Run `.venv/Scripts/python.exe -m unittest backend.test_api backend.test_ai_studio backend.test_soap_rag -q` for API, general-model routing, site evidence, bounded history, off-topic controls, queue/deadline recovery and privacy checks. `npm run test:guide-general` checks a real non-FAQ answer, Arabic game help, old-tab reconnection and off-topic refusal in the browser. `npm run test:guide-loading` simulates hung network/model requests with shortened test timers. Browser tests use QA port 8001 and block production API port 8000. Screenshots and live model checks are saved in `artifacts/`.

`.venv/Scripts/python.exe scripts/test-local-rag-live.py` runs 28 diverse real-model checks against QA port 8001: general soap science, manufacturing, history, Palestinian Arabic, product and gift recommendations, conversation follow-ups, game controls, rewards, unavailable company details, unrelated topics and prompt injection. It records every actual answer, response mode, cited evidence, timing and content-check result in `artifacts/local-rag-acceptance.json` for human review. Normal answers must report a successful local model connection; returning a canned source excerpt does not pass. Use `--only id1,id2` to rerun specific cases. These are bounded regression checks, not a guarantee against all hallucinations or injection techniques.

Normal questions use one concise model pass. A second pass is reserved for detected selection-rule contradictions or false refusals/uncertainty, rather than running for every yes/no question. A false refusal of a recognized website question also triggers that review. The API reports `generation_count` for successful replies so generated answers and extra review passes are inspectable. Retrieval and generation remain inside the original bounded deadline; CPU replies can take one to two minutes, and the browser allows up to 200 seconds. Proxy environment variables are ignored for local inference. Scientific references, company facts and creative gift suggestions remain distinct; unavailable product formulas, prices or medical evidence must be acknowledged.


Public, standalone generated answers can be reused from a bounded in-memory cache (64 entries, 10-minute TTL). Keys include model, language, normalized question and current source content, so changed reward rules invalidate old answers. History-dependent responses, gifts, product recommendations, balances, medical suitability and ordering are excluded. The API reports `cached` and `generation_count`; `use_cache=false` forces an actual local generation for acceptance tests. No cache is written to disk.

The Arabic compound rewards question is covered by targeted retrieval and browser regression checks: earning rules and craft-score distinctions must both be present immediately and survive an interrupted model request. Measured timings are in `artifacts/rewards-latency-check.json`; the preview, uncached generation and cached result are reported separately. This does not claim that every new local-LLM response is instantaneous.
