# Display fonts

Bundled locally so neither the site nor the app requests Google Fonts.
Both families are under the SIL Open Font License 1.1.

- Rammetto One (Latin): `rammetto-one-latin.woff2` (web subset) and `rammetto-one.ttf` (app).
- Lalezar (Arabic): `lalezar-arabic.woff2` (web subset) and `lalezar.ttf` (app).

The web home page (`src/HomeStory.web.tsx`) loads the woff2 files. The app loads the TTF files through
`src/displayFont.ts` (expo-font) for the large display words.
