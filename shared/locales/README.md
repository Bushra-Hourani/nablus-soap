# Turkish, Japanese and Finnish

The existing nine languages remain available. The additional language codes are
`tr` (Türkçe), `ja` (日本語) and `fi` (Suomi). Their writing direction is LTR;
Arabic keeps RTL layout.

`tr.json`, `ja.json` and `fi.json` contain bundled translations of the existing
public English copy. `reviewed.json` overrides terminology, product names,
important instructions, company disclaimers and dynamic templates. It takes
precedence in both the frontend and backend. The initial draft dictionaries were
prepared with an offline translation model; they have not been professionally
proofread by native speakers. No model files or translation service are shipped.

When changing public copy, add the exact English source and all three translations
to `reviewed.json`. Preserve every `{0}`, `{1}`, etc. placeholder, factual number,
negation and limitation. Do not add medical claims. Keep URLs, catalog IDs, country
codes, input values and stored records unchanged. New arbitrary text entered by
an administrator needs its own translation entries; it is not sent to an external
translator automatically.

`src/translations.ts` and `src/Localization.tsx` provide the shared render boundary;
`localizedNative.tsx` and `localizedSvg.tsx` cover visible copy and accessibility
labels. Components can opt out with `localize={false}` for brand names or customer
text. Navigation, event handlers, image/video assets, IDs and storage are unchanged.
The selected language persists through the existing language preference.

The assistant receives the selected language name in its local Qwen prompt.
Localized retrieval aliases cover products, gameplay, gifts, concerns and follow-up
questions. Approved evidence and conservative fallback replies use the same bundled
dictionaries; source IDs and links stay unchanged. An unreliable multilingual model
classification falls back to website evidence. No paid provider was introduced.
Existing conversation turns retain the language in which they were written.
The original English WebVTT remains intact. The film now uses explicit WebVTT
tracks and matching cue mirrors for all twelve languages; captions bypass this
general UI translation layer. See `assets/intro/README.md`.

Checks: `npm run typecheck`, `npm run build:render` (local export only),
`python -m unittest backend.test_localization backend.test_soap_rag backend.test_skincare backend.test_world`,
and `node scripts/browser-language-check.cjs` (local preview on 8081; isolated QA
API/database and Chrome profile). No deployment or push is part of these checks.
