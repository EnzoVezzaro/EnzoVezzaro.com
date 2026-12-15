# Portfolio 2027 — The Rebuild

Design research: [Scroll Craft by Nate Herk](https://github.com/nateherkai/scroll-craft/tree/75d81f74e83692add18cd7a8a8e078b8a887a579/plugins/nateherk-design/skills/scroll-craft), reviewed at `75d81f7`. Used as a design reference, not shipped as a runtime dependency. No vendor scripts or generated assets were downloaded.

## Brief
Self-authored design decisions, not a user interview. The requested experience is a button that lets ten visibly distinct agent cursors transform the website into an entirely new 2027 edition. The premise, creative constraint, and portfolio owner are supplied; the aesthetic choices below are implementation decisions.

1. Vibe: editorial, tactile, precise, exploratory. References in other media: a registration proof from an offset press, a technical exploded drawing, a numbered gallery edition.
2. Journey: familiar homepage → operator activates the rebuild → live interventions → finished masthead → proof of work → contact.
3. Energy: quiet and ordered; rapid, bounded acceleration on activation; then a deliberate drop in speed for reading.
4. Feeling: recognition → curiosity upon opting in → delight as the crew changes real elements → confidence while browsing actual work → an easy way to get in touch.
5. Signature: ten independent cursor specialists rebuild one live page, then the completed homepage's folio opens like an exploded registration proof as the visitor scrolls.
6. Range: warm editorial paper against oxblood ink with a sparse yellow operator accent; separate muted technical palette for the archive. No simulated console log divorced from the page.
7. Distinct scenes and purposeful hard cuts; not a continuous flythrough.
8. Assets: site and GitHub work links, type already licensed and installed by the repo, and an original vector plate. The world is explicitly illustrated because it depicts an interface in assembly.

**Peak:** “I pressed one button and watched a ten-person cursor crew rebuild the site around me.” Act 02. The pause afterward leaves the updated hero readable.

## Scroll score and layer contract
- **01 / Archive — flow:** conventional grid, no scroll gestures required.
- **02 / Rebuild — kinetic and reveal:** the button triggers a finite, cancellable sequence; real elements turn over at each milestone. The overlay is decorative and cannot eat clicks. Status and skip remain available.
- **03 / Registration proof — parallax:** graph paper backdrop, offset angular subjects, and fine type labels live on different planes; geometry follows scroll only while on screen. Mobile has its own layout and relative placement. Reduced motion keeps all planes visible and static.
- **04 / Project index — pin + flow:** the field-notes sidebar sticks on wider viewports, with an ordinary reading order and in-page links. On phones this becomes a plain sequence.
- **05 / Contact — stillness:** one direct action, archive and source links, no continuous movement.

Independent, deterministic roles are browser state, not live AI or visitor data. The finished edition does not need network calls to transform and can be skipped to directly.

## Preview and QA

```sh
npm ci --legacy-peer-deps
npm run dev -- --hostname 127.0.0.1 --port 4177
```

The original lockfile does not include the newer npm peer resolution; the branch adds no production dependency. Open `http://127.0.0.1:4177/`, activate **Run the 2027 rebuild**, watch the agents or choose **Skip animation**. Replay and back-to-classic are always available after the handoff. The archive routes stay at `/projects` and `/articles`.

Run the real Chromium regression from the repository root when Playwright and Chromium are available: `node tests/e2e/portfolio-2027.cjs`. The script can use an existing install through `PORTFOLIO_PLAYWRIGHT` and an existing Chrome through `CHROME_EXECUTABLE`; `PORTFOLIO_BASE_URL` can target another local port. It captures archive, active cursors, finished hero, project list and contact at 1440, 390 and 320 pixels, plus a reduced-motion pass, to `FOLIO_QA_DIR` (default: `/tmp/portfolio-2027-evidence`).
