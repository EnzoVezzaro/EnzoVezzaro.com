# Portfolio 2027 project studio

The classic homepage remains the entry point. Run the 2027 rebuild, then open **Work**. Six animated cursors bring six separate pieces of each real cover into a viewport-sized workbench. The pieces rotate/translate into their slots before the page tour takes over. The cursors simulate editorial and layout work; they do not run models or edit the source projects.

The initial assembly takes 1.58 viewport heights of real scroll. The captured page then advances slightly slower than the visitor's scroll, with a hold at the end. Visitors can reverse any part of the sequence or use the down-arrow link to skip to the next project. Every scene links to its live source. The closing scene keeps the same ten cursors in motion only while visible, with a Pause button and a reduced-motion fallback. Reduced motion also removes sticky construction and displays static covers with the original links.

## Capture sources

1440px desktop and 440px phone captures, verified December 15, 2026:

- Kitty: https://kitty-game-composer.vercel.app/
- ProAgents: https://proagents.reposell.dev/
- Quisqueya repository: https://github.com/EnzoVezzaro/Quisqueya
- Body4AI: https://www.body4ai.com/
- AI Garage NYC: https://aigarage.nyc/#/2026

Kitty, ProAgents, Quisqueya and Body4AI use full-document WebP scans, from top to footer. AI Garage has animated, pinned sections, so its tour sequences ten real viewport captures from the source's opening to its contact section. Keeping those actual scroll states avoids the empty sticky tracks created by a single full-page capture. Captures are visual, not interactive embeds.

Browser regression: `tests/e2e/portfolio-2027.cjs` checks individual assembly states, real source media, document travel and bottom, every project's viewport size, reduced motion, and pausing/resuming the closing crew.
