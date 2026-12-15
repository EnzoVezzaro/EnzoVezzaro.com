# Portfolio 2027 — The Rebuild

Design research: [Scroll Craft by Nate Herk](https://github.com/nateherkai/scroll-craft/tree/75d81f74e83692add18cd7a8a8e078b8a887a579/plugins/nateherk-design/skills/scroll-craft), reviewed at `75d81f7`. Used as a design reference, not shipped as a runtime dependency. No vendor scripts or generated assets were downloaded.

## Night Build

The opening is the actual master homepage, not a recreation. The production Layout, Navbar, Hero, featured projects, About, Technical and Footer remain intact. Only the launch control is added visually. On narrow screens it docks between the avatar and menu, out of the way of the contact buttons.

## Scroll score and layer contract

1. **Familiar page / flow:** let the visitor browse normally until they choose the rebuild. The button works with mouse, touch or keyboard.
2. **Ten edits / kinetic:** each named cursor measures the element it is about to change. Starting with the real navigation, animated typing line and name, the sequence replaces the grid, introduction, links, artwork, depth, index, contact and controls. A progress dock offers Skip (also Escape) and Cancel. All steps run deterministically in the browser, not as live AI requests.
3. **Night Build / release:** oversized Inter, Fira Code and cyan on near-black. The opening code fragment returns on the control rail. The headline takes focus, without stealing focus during the edits. Replay or return to classic at any time after release.
4. **Logo companion / parallax:** Enzo’s original logo is the single hero centerpiece, built as a beveled 3D medallion with 48 tangent side faces. Borrowing the anchor idea from AI Garage NYC, the very same object turns, scales down and travels through the five projects and About, then settles face-on at contact. It uses native scroll geometry and frame-rate-independent easing, not an external model or WebGL. Reduced motion keeps the original logo still in the hero.
5. **Five projects / pin + flow:** sticky heading on wide screens; ordinary reading order on phones. Real links lead to each project. About, articles, email and the machine-readable notes close the page without scroll capture.

## Preview and QA

```sh
npm ci --legacy-peer-deps
npm run dev -- --hostname 127.0.0.1 --port 4177
```

The original lockfile does not include the newer npm peer resolution; the branch adds no production dependency. Open `http://127.0.0.1:4177/`, activate **Run the 2027 rebuild**, watch the agents or choose **Skip animation**. Replay and back-to-classic are always available after the handoff. The archive routes stay at `/projects` and `/articles`.

Run the real Chromium regression from the repository root when Playwright and Chromium are available: `node tests/e2e/portfolio-2027.cjs`. The script can use an existing install through `PORTFOLIO_PLAYWRIGHT` and an existing Chrome through `CHROME_EXECUTABLE`; `PORTFOLIO_BASE_URL` can target another local port. It captures archive, active cursors, finished hero, project list and contact at 1440, 390 and 320 pixels, plus a reduced-motion pass, to `FOLIO_QA_DIR` (default: `/tmp/portfolio-2027-evidence`).
