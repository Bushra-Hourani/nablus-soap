# Olive atelier hero artwork

`olive-atelier-hero.png` is original AI-generated editorial concept artwork created for this project on December 11, 2026 using the built-in image generation tool. It depicts an illustrative soap bar, olive oil, olive branches and stone plinth. It is not a photograph of the company's factory, a product certification or a manufacturing instruction. It has a real alpha channel and is bundled locally.

Art direction was informed by the large product composition of the user-supplied reference: https://motionsites.ai/design/honey-crock-story . No source code or image from that template is included.

The interactive Discover hero in `src/SoapShowcase.tsx` now uses the existing company photographs of mint, lavender, fig and lemon. SVG display clips isolate the bar from its packaging without modifying the original image files. Each selection changes the real catalog product, photograph, linked details, botanical illustration and color palette. Separate SVG oil sculptures, floating transforms and a pulsing shadow provide independent movement and pointer parallax. The botanical and oil shapes are editorial illustrations, not product benefit claims. Motion pauses offscreen, during the intro and in background tabs, and respects reduced motion. The original composite artwork and experimental plates remain available to other existing components; Discover no longer uses that composite as its hero.

The current Discover redesign takes the continuous ingredient-flow idea from https://motionsites.ai/design/stone-mill-matcha and applies original Nablus layouts, locally bundled company photography, existing translated copy, and olive/ivory/gold styling. No reference image, source code, or additional runtime dependency is included.
