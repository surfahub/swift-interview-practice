# Interview Practice · Swift & Apple Platforms

An independent, static educational practice interface for Swift and Apple-platform engineering interviews. This is **not a collection of actual employer interview questions**. This edition contains 43 independently written, primary-source-reviewed practice cards, including eight added on January 1, 2027. The IDs are intentionally stable; future editions can add other reviewed cards without renumbering.

**Try the live practice site:** [Swift Interview Practice](https://surfahub.github.io/swift-interview-practice/)

## Run locally

No runtime dependencies, build step, external fonts, analytics, or CDN. Serve this folder rather than opening the HTML with `file://`:

```sh
python3 -m http.server 8080
```

Open http://localhost:8080. The interface loads `cards.json` using a relative URL. Practice mode conceals answers until requested; Browse opens prompts by stable ID. Topic, search and status filters compose. Share a card URL with `#card=<stable-id>`. Marks are browser-local, optional and resettable. No user identity or content is collected.

## Content format and review

Each card has string fields `id`, `topic`, `question`, `answer`, `followUp`, `originStatus`, `evidenceStatus`, and a `sources` array of objects with `label` and HTTPS `url`. IDs must be unique, stable URL-safe strings. Use independently written explanations, verified official public primary references, accurate provenance/evidence labels, and no employer or private course content.

```sh
npm test
npm run check:publish
```

The first checks schema, pure functions, and simulated DOM interactions. The second rejects the initial synthetic fixtures and requires at least 18 non-mock sourced cards. The current 43-card deck passes this gate. It cannot establish copyright permission or factual accuracy; conduct a separate review.

## GitHub Pages deployment

In Settings > Pages, deploy from the `main` branch and root directory. Relative paths and `.nojekyll` make the site work at a repository subpath. Future updates should pass both checks and technical and editorial review before deployment. Only original educational scenarios and verified public documentation links belong in this repository.

Portfolio project curated for Vladislav Tugolukov with AI-assisted drafting and independent technical review. Not affiliated with Apple or any employer; no private course material or employer-provided interview prompts are included.

## Verification

Six Node tests passed (five pure-function checks plus one simulated DOM entry-point interaction contract, not a browser or visual test); the 43-card publication integrity gate passed. The eight January 1 cards are documentation-reviewed design and language examples, not new Swift runtime tests. The first edition's GitHub Pages deployment succeeded. Desktop Chrome smoke verification on December 29, 2026 loaded all 18 cards, revealed the first reference answer, concealed the next card’s answer, filtered four macOS cards, opened Browse mode, cleared filters, and returned to Practice. Mobile viewport and assistive-technology interaction tests have not been performed.
