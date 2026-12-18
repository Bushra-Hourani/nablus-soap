# Company skincare classifications

`skincare.json` is shared by the website finder and the guide's retrieval sources. These are the **Suggested Products** lists on the four official skincare category pages linked from the supplied company About page, checked on 2026-12-14. They are company suggestions, not independently verified health benefits or medical treatments. Only names and category membership are used; promotional treatment claims are not imported.

The existing catalog stays intact. The UI intersects each official list with active local product IDs, retains official ordering, and explicitly lists company suggestions absent from this catalog. It never substitutes unrelated products. In particular:

- `black-seed` is this project's name for the company's Black Cumin / حبة البركة.
- Grapes, Camel Milk and the company's **liquid** Rose product are absent from the current 19-variety catalog. The existing rose photo does not make that liquid product a selectable catalog item.
- The official Arabic Dry Skin page labels its third suggestion **حليب الاتان**, and the English page says **Donkey Milk**. The Arabic card incorrectly links to the goat-milk URL. We map by the matching bilingual label to `donkey-milk`, not by that inconsistent link.
- There are **nine** suggestions on the Arabic Wrinkles and Aging page, including Lemon at the end.
- Photos already exist for some varieties. Other cards use the existing herbal collection photograph with an explicit **Collection photo** label, rather than mislabeling another soap's photograph.

Raw HTML verification copies are kept in the ignored local `.tools/skincare-reference/` folder. Recheck the category lists on the official site before changing this file; do not infer categories from ingredient descriptions or general medical knowledge.

Validation: `npm run test:skincare` checks source mapping, bilingual retrieval, follow-ups, injection refusal, and model-response grounding with a mocked Ollama transport. `npm run test:skincare-browser` requires the local frontend on port 8081 and Chrome; it starts its own API on 8101 with a disposable SQLite database. It checks every available product link, Arabic/English, keyboard navigation, mobile layouts, Guide integration, and disabled-product/assistant settings without changing the user's saved data. Browser artifacts stay in ignored `artifacts/`.
