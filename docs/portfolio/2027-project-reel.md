# Portfolio 2027 project reel

The classic homepage remains the entry point. The timeline begins only after the visitor runs the 2027 rebuild. Inside the edition, each chapter briefly sketches a browser composition, then exposes an unmodified screenshot of the project's real site. FRAME, TYPE and BUILD are a staged motion graphic, not running AI agents. Original sites open via their own links; no third-party iframe, requests or model calls are needed for the reel.

Each chapter fills the viewport on desktop and phones. Native scroll holds the current full-screen scene: FRAME builds the top band, TYPE builds the middle band from the opposite edge, and BUILD reveals the lower band. The source remains fully visible for the remainder of that chapter, with a subtle camera push before the next project scrolls in. Scrolling backward reverses the build. Each scene has links to the original site and the next chapter. Reduced motion bypasses the masks, pinning and cursor animation.

Desktop Chromium source captures (1440×900, December 15, 2026), stored as WebP:

- Kitty: https://kitty-game-composer.vercel.app/
- ProAgents: https://proagents.reposell.dev/
- Quisqueya: https://enzovezzaro.github.io/Quisqueya/
- Body4AI: https://www.body4ai.com/
- AI Garage NYC: https://aigarage.nyc/#/2026

Four projects also have original 440×940 phone captures. Quisqueya keeps its landscape game screen on phones.

Refresh by capturing the public pages at 1440×900 and replacing the correspondingly named files under `public/img/night-build/`. Check that the expected project screen loaded before replacing a capture.

Browser coverage: `tests/e2e/portfolio-2027.cjs`.
