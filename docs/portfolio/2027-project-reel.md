# Portfolio 2027 project reel

The classic homepage remains the entry point. The timeline begins only after the visitor runs the 2027 rebuild. Inside the edition, each chapter briefly sketches a browser composition, then exposes an unmodified screenshot of the project's real site. FRAME, TYPE and BUILD are a staged motion graphic, not running AI agents. Original sites open via their own links; no third-party iframe, requests or model calls are needed for the reel.

The visual rhythm follows Scroll Craft's separate planes and actual source media, with five wipe directions/shapes, a readable hold after each reveal, and one wider closing scene. AI Garage NYC's 2026 site was the reference for a layered close, large type and native scrolling. At narrow widths the chapter stays in normal flow; reduced motion makes every capture visible immediately and removes pinning and cursor animation.

Desktop Chromium source captures (1440×900, December 15, 2026), stored as WebP:

- Kitty: https://kitty-game-composer.vercel.app/
- ProAgents: https://proagents.reposell.dev/
- Quisqueya: https://enzovezzaro.github.io/Quisqueya/
- Body4AI: https://www.body4ai.com/
- AI Garage NYC: https://aigarage.nyc/#/2026

Four projects also have original 540×675 phone captures. Quisqueya keeps its landscape game screen on phones.

Refresh by capturing the public pages at 1440×900 and replacing the correspondingly named files under `public/img/night-build/`. Check that the expected project screen loaded before replacing a capture.

Browser coverage: `tests/e2e/portfolio-2027.cjs`.
