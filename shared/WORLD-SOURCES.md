# From Nablus to the World

Checked 2026-12-15. Country connections visualize the requested destinations; they do not assert stock, shipping coverage, exclusivity, or a branch in every country. Approximate country points are used, not partner addresses or shipping routes.

- Japan: https://nablus.jp/ describes its Japanese sales role for the brand. The brand owner/importer also provides https://yourorganics.co.jp/documents/nablus-brand.pdf.
- Germany: https://www.nablussoaps.de/ identifies Nablus Soap Company's brand and products. The corresponding Frankfurt supplier is also named at https://www.wolkenseifen.de/nablus-soap/.
- Finland: https://www.nablussoap.fi/yhteys/ explicitly identifies Antcode Oy as the official representative/importer.
- USA: https://halapalestine.com/collections/nablus-olive-oil-soap lists products under Nablus Soap Company. **Retailer only**; no authorization or exclusivity inferred.
- Indonesia, Malaysia, Singapore, South Korea, Turkey, Oman and Spain: no distributor URL is asserted in this directory. Availability inquiries go to the private admin inbox. Historical exports and generic sellers of other Nabulsi soap brands are not sufficient proof of a current distributor for this company.
- Netherlands (NL / هولندا): an inquiry-only destination at an approximate country-level point (52°N, 5°E). No distributor, partner, stock, or shipping information is asserted. Both inquiry types use the existing private admin inbox. Its name is localized in all twelve languages.
- Contact: https://nablussoap.ps/contact/ (Arabic: https://nablussoap.ps/ar/contact-ar/). The displayed phone numbers have been normalized by removing spaces: `+97 09 2501006` → `+97092501006`, fax `+97092501004`, mobile `+970599238488`. Email `info@nablussoap.ps`. Location shown at city level, Nablus, Palestine.

The bundled defaults seed `world_directory` once. The one-time `add-netherlands-v1` migration appends a missing Netherlands entry to older directories without replacing country edits, contact details, or saved requests. The migration marker is retained with database imports, so later admin choices to hide or remove the country are respected. Admin edits persist separately from existing product/game settings. Submissions require a visitor session, explicit contact consent, validated fields, and are visible only to authenticated admins. An idempotent reference protects retries. Requests are stored locally in the existing database; no email is sent. Admin status changes do not send messages or grant distributor status. At most 200 recent requests are shown, with a total count.

Geography: Natural Earth 1:110m land, public domain: https://www.naturalearthdata.com/about/terms-of-use/ ; source https://github.com/nvkelso/natural-earth-vector/blob/master/geojson/ne_110m_land.geojson. Projected into `world-land.json` for local SVG rendering. The map makes no runtime requests to a map provider and needs no map API key.

Checks: `npm run test:world` uses disposable SQLite databases for validation, authorization, request retries, private inbox access, status changes, editable data persistence and rate limiting. `npm run test:world-browser` requires the local frontend on 8081 and Chrome, then creates its own temporary API on 8102/database and browser profile; it tests the public form through the actual admin UI without touching user data. Images and logs are kept in ignored `artifacts/`.

Netherlands checks: `node scripts/browser-netherlands-check.cjs` uses an isolated API/database on 8105 and checks all twelve country names, both inquiry kinds in every language, map geometry, admin editing/status updates, and mobile layouts. No distributor information is added without evidence.
