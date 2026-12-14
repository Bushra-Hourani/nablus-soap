# Our Story redesign

The opening image is an interpretive scene inspired by olive-oil soap-making. It is labeled as AI-created artwork on the page; it is not presented as an archival photograph or a photograph of the company's own premises.

## Saved artwork

- Production asset: `assets/story/heritage-hero.jpg` — 1600px wide, approximately 236 kB.
- Full generated original: `assets/story/heritage-hero-original.png`.
- Generation mode: built-in image-generation tool, not the CLI or an external paid API integration.
- Original company photograph used in the history panel: `assets/story/company-soap-detail.jpg`, from https://nablussoap.ps/wp/wp-content/uploads/2016/05/abpimg3c.jpg .

## Final generation prompt

Use case: photorealistic-natural editorial brand photography. Create one sophisticated landscape website hero photograph for the history/story section of a Nablus olive-oil soap brand. A richly textured close view of simple cream-colored handmade square olive-oil soap bars, modest irregular edges and faint natural surface pores, neatly stacked on a worn warm limestone workbench in the foreground. One authentic olive branch with a few small olives rests beside the bars, and a subtle amber glass vessel of olive oil catches warm light. In the softly blurred background, evocative old Palestinian limestone workshop architecture and orderly tall stacks of pale square soap bars curing in the distance. Quiet, confident craftsmanship, tactile materials, a sense of generational continuity. Natural late-afternoon window light, cinematic yet believable, muted olive greens, warm ivory and stone, elegant contrast, refined premium magazine photography, sharp foreground textures, gentle depth of field, no glossy plastic or fantastical elements. Wide horizontal composition about 16:9, visually balanced and suitable for a responsive website hero cropped on mobile. Keep the center and right foreground interesting; leave some calmer darker negative space on the left for optional overlaid site text. No people, no logos, no inscriptions or lettering on soaps, no typography, no dates, no watermark, no frame. This is contemporary interpretive artwork inspired by the craft, not an archival photo of an identifiable real factory.

## Historical sources

- Company founding in 1971, Mojtaba Adnan Tbeleh, the family's account of four centuries of craft knowledge, and the account of the traditional cutter's name: https://nablussoap.ps/about/ and https://nablussoap.ps/ar/about-ar/ .
- Recognition of the Palestinian soap-making tradition in 2024: https://ich.unesco.org/en/RL/tradition-of-nabulsi-soap-making-in-palestine-02112 . The inscription concerns the tradition; it is not displayed as a company certification.
- Wider context connecting Nablus, olive oil, workshops and the 2024 inscription: https://whc.unesco.org/en/tentativelists/6956/ .

The page uses original Arabic and English writing. It omits the reference site's medical promises, blanket environmental claims, and unverified accounts of a 1934 analysis or royal customers.

## Implementation and verification

- `src/HistoryStory.tsx` contains the new page; `src/Story.tsx` preserves the existing component entry point.
- `src/storyContent.ts` contains the copy, sources and timeline. Only exact previous starter copy is upgraded. Custom admin edits remain intact. The same normalization is applied when loading local state, server config and the admin editor.
- Reward settings, balances, saved designs, product records and the local chatbot are preserved.
- The timeline supports mouse, touch, keyboard activation and arrow navigation. Existing craft illustrations, product links, workshop links and optional admin-configured company video remain available.
- Checks: `node scripts/test-history-content.cjs`, `npm run typecheck`, and `node scripts/browser-history-check.cjs`. Browser checks run against QA port 8001 with production port 8000 blocked.
- Browser evidence is saved under `artifacts/history-*.png` and `artifacts/history-check.json`.

Preview: http://localhost:8081 → Our story / حكايتنا.
