# Nablus company workspace

The customer site and its navigation remain unchanged. Use the management link in the footer, then the existing company password. Optional **Remember me** lasts at most 24 hours, is checked on the server, and ends when you sign out. Passwords are never saved in browser storage. Keep remembered sessions on a trusted device.

## Working with the dashboard

- **Overview:** recorded QR scans, workshop starts, finishes, consented saved designs, reviews and reward transactions. Date filters use UTC. The comparison uses the same elapsed duration immediately before the selected period. Event totals can include repeated actions; visitor accounts are not necessarily different people.
- **Customer Insights:** ordered workshop steps and preferences from saved designs whose owners consented to analytics. “Next step not observed” is an observation, not proof that a person abandoned the experience. Completion rates require a start and later completion from the same account and game. Campaign rates additionally require an earlier scan by that account for that campaign. Unlinked events never become conversions.
- **Products:** search, filter, reorder, hide, feature and edit existing records. Product IDs remain stable. New products start hidden. Enter translated names and descriptions under each language. Image URLs must use HTTPS. Identify official photographs and concepts honestly; the site retains its bundled images when no external URL is supplied.
- **Campaigns & QR:** the default public address is `https://nablus-soap.onrender.com`. Save changes before copying or exporting PNG/SVG codes. Local/private addresses cannot be published as customer campaign links. Existing campaign IDs remain intact. The updated campaign configuration must eventually be deployed before a newly created local campaign works on the public site; this task does not deploy it.
- **Customer Feedback:** product/date filters, actual ratings, rating-based sentiment and recurring keyword themes. Automatic rules are labelled and can miss nuance. Read the original review before acting. Marking a review as reviewed does not change or remove its text.
- **Global Markets:** all existing countries, including the Netherlands; partner evidence, contact details, inquiries and status management. A partner link requires its source and verification date. Country-selection counts start when this feature is used with analytics consent; past country interest is not reconstructed.
- **Loyalty & Rewards:** current balances cover all history, while earnings and transactions follow the date filter. Game skill scores are separate. Changing reward rules affects future awards, never existing balances. Opening balances are carried history, not newly earned points. The reward code remains a prototype, not an integrated checkout discount.
- **Content Management:** edit homepage, story, products, video and translations. Preview draft text, save to publish to the connected customer site, or restore only the current section's draft. Empty translation overrides preserve the existing website copy. The original narration, video and twelve subtitle tracks remain intact. Stable external video URLs are optional. Uploads stay disabled because durable upload storage is not configured.
- **Zaytouna Business Intelligence:** asks about recorded metrics, preferences, feedback, campaigns and markets. Free production uses a clearly labelled evidence/rules summary. Local Ollama/Qwen can draft an explanation from aggregate evidence; verify its text against the attached metrics. Small samples are flagged. The optional existing campaign planner remains available.
- **Marketing Planning:** the earlier research fields and deliverable counts are retained. These are manually entered plans, separate from customer analytics.

Save banners show pending configuration changes. Market edits have their own save controls. Browser-close warnings protect unsaved drafts; moving between workspace sections retains them. Signing out with pending edits asks whether to save, discard or stay.

## Local verification and boundaries

`scripts/test-admin-local.py` clears production database settings before importing the API. The SQLite suites and browser fixtures use isolated local files. `scripts/test-admin-postgres-local.py` uses only the separate loopback QA cluster on port 55439; it never reads `.env` or a Neon URL. The original company password and live database are not changed.

Useful checks:

```text
node scripts/test-admin-ui.cjs
.venv\Scripts\python.exe scripts/test-admin-local.py
npm run typecheck
npm run build:render
node scripts/browser-admin-workspace-check.cjs
npm run test:subtitles
```

Run type checking before the production export, not while the export replaces generated bundles. The browser check requires Chrome, the built `dist` folder and the existing Python environment. Its accounts, reviews and events are synthetic and confined to its disposable database. Browser screenshots and downloads are saved under ignored `artifacts/`.

No push, deployment, live Neon migration or paid service is part of this work. Translation coverage is checked for all twelve locales; professional native-language editorial review remains useful for production copy.
