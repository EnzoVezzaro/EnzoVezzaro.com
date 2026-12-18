# 2027 portfolio: original project pages

First visits open the classic homepage. Returning visitors who chose 2027 go directly to that edition when browser storage is available. The 2027 edition keeps the classic entry and builds its own dark, NYC-influenced shell. **Work** does not put projects into generic cards or reconstruct them from screenshots. Each scene is a locally hosted copy of the public project's original rendered document, using the project's own HTML, CSS, typography and image assets. Quisqueya shows its original public GitHub repository.

Each preview reserves one screen. Preview and Top switch between the original landing page and a selected section inside the frame. Visit opens the live site, and Next moves to the next project or GitHub section. On AI Garage, the long sticky setup lane is flattened while preserving its original selected setup and authored sections.

## Design references

- AI Garage NYC, `cac9bb2`, `src/v2026/ActsOpen.tsx` and `v2026.css`: use its split hero, full-scale Archivo letters, thin panel rules and light editorial section against dark.
- Underground Engineer NYC, `167283e`, `src/styles.css`, `src/screens/Gate.tsx` and `src/components/Hud.tsx`: use the orange signal, monospaced captions, line-and-station detail and dark framed side panel. Do not import its entry gate, private files or other assets.
- Preserve Enzo’s own mark, authored story, real project documents, and the classic site. The design changes are confined to the portfolio edition.

Why I Build and HSTACK appear before Selected Work. The project previews lead into the GitHub section.

## Motion and pacing

All five previews build once when at least 5% of the scene enters the viewport. Assembly takes 2.7 seconds and uses clipping and transforms on real DOM targets. Elements with existing clip paths keep their source masks. Leaving mid-build or choosing Preview completes the edits. Scrolling back keeps the completed view. Reduced motion skips assembly. No chapter pins the page or requires extra scrolling.

Three persistent cursors move from the intro through the project previews to contact. Enzo’s mark travels between reserved positions as a 3D medallion, with a static fallback for reduced motion or unavailable WebGL.

## Refresh a copy

`node scripts/capture-project-stage.cjs [kitty|proagents|quisqueya|body4ai|garage]` uses a fresh unauthenticated Chromium context to capture the public document and fetch its assets. Set `PORTFOLIO_PLAYWRIGHT` or `CHROME_EXECUTABLE` when using an existing installation. Review visual output and commit the generated documents and assets together. No website is written to or deployed by the capture script.

- Kitty: https://kitty-game-composer.vercel.app/
- ProAgents: https://proagents.reposell.dev/
- Quisqueya: https://github.com/EnzoVezzaro/Quisqueya
- Body4AI: https://www.body4ai.com/
- AI Garage NYC: https://aigarage.nyc/#/2026

The frames use same-origin access only for parent-controlled previews, no allow-scripts or top navigation; a separate CSP blocks scripts, external resources and form actions. The generated copies carry a noindex directive. The Playwright regression checks the original heading, real scroll height, automatic assembly, Preview/Top controls, cursor motion, same-origin asset isolation, and preserved portfolio hero and footer.
