# 2027 portfolio: original project pages

The site starts on the unmodified classic homepage. The 2027 edition restores the previous Night Build hero and closing scene. **Work** does not put projects into generic cards or reconstruct them from screenshots. Each scene is a viewport-sized, locally hosted copy of the public project's original rendered document, using the project's own HTML, CSS, typography and image assets. Quisqueya shows its original public GitHub repository.

The outer page targets actual elements of each document: its own navigation, headline, artwork or content, and action. Cursor paths are measured against those elements. Once the page has been assembled, native scrolling moves through that document itself. The motion is reversible. Next and Open original remain visible throughout. The static, responsive preview does not run the source site's JavaScript; use Open original for fully interactive features. On AI Garage, the long sticky setup lane is flattened while preserving its original selected setup and authored sections.

## Refresh a copy

`node scripts/capture-project-stage.cjs [kitty|proagents|quisqueya|body4ai|garage]` uses a fresh unauthenticated Chromium context to capture the public document and fetch its assets. Set `PORTFOLIO_PLAYWRIGHT` or `CHROME_EXECUTABLE` when using an existing installation. Review visual output and commit the generated documents and assets together. No website is written to or deployed by the capture script.

- Kitty: https://kitty-game-composer.vercel.app/
- ProAgents: https://proagents.reposell.dev/
- Quisqueya: https://github.com/EnzoVezzaro/Quisqueya
- Body4AI: https://www.body4ai.com/
- AI Garage NYC: https://aigarage.nyc/#/2026

The frames use same-origin access only for parent-controlled motion, no allow-scripts or top navigation; a separate CSP blocks scripts, external resources and form actions. The generated copies carry a noindex directive. The Playwright regression checks the original heading, real scroll height, successful movement to footer, cursor motion, same-origin asset isolation, and preserved portfolio hero and footer.
