# 2027 portfolio: original project pages

The site starts on the unmodified classic homepage. The 2027 edition restores the previous Night Build hero and closing scene. **Work** does not put projects into generic cards or reconstruct them from screenshots. Each scene is a viewport-sized, locally hosted copy of the public project's original rendered document, using the project's own HTML, CSS, typography and image assets. Quisqueya shows its original public GitHub repository.

The outer page targets actual elements of each document: its own navigation, headline, artwork or content, and action. Cursor paths are measured against those elements. After the hero is assembled, native scrolling reveals one selected section of the original document: Discover, What a profession is made of, the GitHub README intro, latest reviews or the opening AI Garage statement. The motion is reversible. Visit and Next remain visible throughout. In reduced motion, the Section and Top controls switch between the same two positions without animation. The preview does not run the source site's JavaScript; use Visit for the full, interactive site. On AI Garage, the long sticky setup lane is flattened while preserving its original selected setup and authored sections.

## Continuous motion

The original-project section uses one fixed cursor crew adapted from AI Garage NYC’s `src/v2026/CardCursors.tsx` (`cac9bb2`): persistent cursor elements, live DOM targets and frame-rate-independent damping. The crew follows the visible original document into its subsequent sections, finishing newly encountered targets and keeping the same identities through project boundaries. Unlike the reference, the crew does not fade out between work zones. The four static markers stay visible with reduced motion without moving between targets.

The supplied logo replaces the knot as the hero centerpiece and follows the page as a single extruded 3D medallion, using the desktop/mobile anchor-and-damping pattern of AI Garage NYC’s `Companion.tsx`. It uses the original image, is non-interactive so it does not steal page input, and displays a flat fallback for reduced motion.

## Refresh a copy

`node scripts/capture-project-stage.cjs [kitty|proagents|quisqueya|body4ai|garage]` uses a fresh unauthenticated Chromium context to capture the public document and fetch its assets. Set `PORTFOLIO_PLAYWRIGHT` or `CHROME_EXECUTABLE` when using an existing installation. Review visual output and commit the generated documents and assets together. No website is written to or deployed by the capture script.

- Kitty: https://kitty-game-composer.vercel.app/
- ProAgents: https://proagents.reposell.dev/
- Quisqueya: https://github.com/EnzoVezzaro/Quisqueya
- Body4AI: https://www.body4ai.com/
- AI Garage NYC: https://aigarage.nyc/#/2026

The frames use same-origin access only for parent-controlled motion, no allow-scripts or top navigation; a separate CSP blocks scripts, external resources and form actions. The generated copies carry a noindex directive. The Playwright regression checks the original heading, real scroll height, a bounded sweep through one follow-on section, cursor motion, same-origin asset isolation, and preserved portfolio hero and footer.
