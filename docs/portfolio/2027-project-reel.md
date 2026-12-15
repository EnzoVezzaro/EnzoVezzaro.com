# 2027 portfolio: original project pages

The site starts on the unmodified classic homepage. The 2027 edition keeps the classic entry and builds its own dark, NYC-influenced shell. **Work** does not put projects into generic cards or reconstruct them from screenshots. Each scene is a locally hosted copy of the public project's original rendered document, using the project's own HTML, CSS, typography and image assets. Quisqueya shows its original public GitHub repository.

Kitty Game Composer is the one extended scroll sequence. Its four agents interact with the real navigation, headline, artwork and action, then reveal the original Discover section. The edit is reversible. The other four projects use compact, unpinned previews: Section and Top switch between the original landing and one selected follow-on section. The same control is available for Kitty when reduced motion is enabled. Visit and Next sit below the content; use Visit for the full, interactive site. On AI Garage, the long sticky setup lane is flattened while preserving its original selected setup and authored sections.

## Design references

- AI Garage NYC, `cac9bb2`, `src/v2026/ActsOpen.tsx` and `v2026.css`: use its split hero, full-scale Archivo letters, thin panel rules and light editorial section against dark.
- Underground Engineer NYC, `167283e`, `src/styles.css`, `src/screens/Gate.tsx` and `src/components/Hud.tsx`: use the orange signal, monospaced captions, line-and-station detail and dark framed side panel. Do not import its entry gate, private files or other assets.
- Preserve Enzo’s own mark, authored story, real project documents, and the classic site. The design changes are confined to the portfolio edition.

Selected Work starts directly after the hero. HSTACK is a short note inside the first-person Why I Build section, with a real fix from this portfolio and a link to the public repository. It does not claim HSTACK ran the repair.

## Motion and pacing

Kitty is the only pinned sequence, reserving approximately two extra viewport heights. Its cursor crew uses real DOM targets and stops updating when the scene is still. Compact previews do not pin or animate; they keep native scrolled navigation and reserve their height before the original documents load. This follows Scroll Craft’s idea of one clear peak, without installing its engine or adding a scroll library.

Enzo’s original illustrated artwork is a stationary link in the top-left header. There is no traveling badge to obscure the title or project content. The contact footer retains its optional cursor motion and pause control.

## Refresh a copy

`node scripts/capture-project-stage.cjs [kitty|proagents|quisqueya|body4ai|garage]` uses a fresh unauthenticated Chromium context to capture the public document and fetch its assets. Set `PORTFOLIO_PLAYWRIGHT` or `CHROME_EXECUTABLE` when using an existing installation. Review visual output and commit the generated documents and assets together. No website is written to or deployed by the capture script.

- Kitty: https://kitty-game-composer.vercel.app/
- ProAgents: https://proagents.reposell.dev/
- Quisqueya: https://github.com/EnzoVezzaro/Quisqueya
- Body4AI: https://www.body4ai.com/
- AI Garage NYC: https://aigarage.nyc/#/2026

The frames use same-origin access only for parent-controlled previews, no allow-scripts or top navigation; a separate CSP blocks scripts, external resources and form actions. The generated copies carry a noindex directive. The Playwright regression checks the original heading, real scroll height, a bounded Kitty sweep, compact Section/Top controls, cursor motion, same-origin asset isolation, and preserved portfolio hero and footer.
