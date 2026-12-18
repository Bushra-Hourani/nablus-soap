# Multilingual application

The shared language manifest is `shared/languages.json`: Arabic, English,
Dutch, German, Chinese, Korean, Spanish, Indonesian, Malay, Turkish, Japanese,
and Finnish. Frontend language types, names, selectors and directions derive
from this manifest.

`shared/messages.json` inventories public English message keys and sentence
fragments. The bundled `shared/locales/*.json` catalogs serve the customer
interface, dashboard and approved assistant evidence. `reviewed.json` contains
targeted editorial overrides. No translation service is called by the running
application, and no paid translation or AI API is required.

`src/Localization.tsx`, `localizedNative.tsx` and `localizedSvg.tsx` localize text,
placeholders and accessibility labels. Imperative exports use the same active
language. Templates preserve their numbered parameters; display localization
does not rewrite product IDs, record IDs, URLs, filenames, reward codes, input
values, customer messages, personal stamps or stored records. CMS translations
take priority over bundled product and page copy.

The language remains in the existing `nablus-language` device-storage key across
navigation and reloads. Existing Arabic row reversal and alignment remain in
place; language direction comes from the manifest. The document language is
updated for browser accessibility and date/number formatting uses the selected
locale.

Both the welcome and history videos retain the original Arabic narration and
existing tracks and cue boundaries. Arabic and English interfaces select the
English subtitle track. Every other interface language selects its own track.

The backend uses the same catalogs in `backend/localization.py`. Native product,
skin-concern and workshop terms resolve to existing catalog IDs and approved
knowledge. Marketing goal IDs are translated only for display. Original
campaign names, company branding and customer-authored records remain original.
In content records, `id` means record identity; Indonesian names belong in an
explicit locale table or `names.id`.

## Maintaining copy

Use the shared translator or localized text components for visible copy. Add
new messages to every language catalog and retain all template parameters.
Use `localize={false}` for original customer text, names, stamps and subtitle
tracks. Previously generated catalog-backed copy can use `translateFrom` or
`translateKnown` when the interface language changes.

The inventory scripts inspect frontend JSX, accessible labels, shared content,
backend messages and approved RAG document titles/bodies without importing the
application or connecting to its database. The coverage check rejects missing
messages, English sentence fallbacks, altered explicit numbers, damaged
parameters and repeated translation of already localized copy.

## Local verification

```powershell
npm run typecheck
npm run build:render
npm run test:i18n
npm run test:subtitles
npm run test:game

$env:LANGUAGE_QA_PRODUCTION='1'
$env:LANGUAGE_QA_STAGES='1'
node scripts/browser-language-check.cjs

$env:ADMIN_QA_ALL_MOBILE='1'
node scripts/browser-admin-workspace-check.cjs

$env:SUBTITLE_QA_PRODUCTION='1'
$env:SUBTITLE_QA_SMOKE='1'
node scripts/browser-subtitles-check.cjs
```

Browser tests create disposable local SQLite databases and dedicated browser
profiles. They explicitly clear `DATABASE_URL`; they do not use the live Neon
database. Captured interface text, screenshots and coverage reports are written
under the ignored `artifacts/` directory. `check-i18n-browser-copy.cjs` compares
rendered copy against the catalogs while preserving original records and brand
names. Chrome and Edge video checks verify advancing playback frames, audio
fallback/restoration, language switching and caption timing.
