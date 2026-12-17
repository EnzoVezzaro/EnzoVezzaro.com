// Excerpts from the linked commits, with shared indentation and trailing spaces removed.
export const archive = [
  {
    era: "Web2", year: 2015, repo: "EnzoVezzaro/beardedncoder_website", title: "Bearded ’n Coder",
    revision: "cf90f817246ecc269b38437ad207eeaa4b557596",
    file: "css/main.css", start: 1506,
    note: "In 2012 I started taking computer science classes at Los Angeles City College after four years studying media art and design in Vicenza, Italy. By 2015 I was building websites and teaching Adobe Muse in Spanish.",
    alt: "My 2015 portfolio with a beard logo and a round portrait overlapping the About Me panel.",
    code: `#about-me .about-me-text1 img {
  -webkit-transform: translate(0px, -115px);
          transform: translate(0px, -115px);
  width: 200px;
  height: 200px; }`,
  },
  {
    era: "Web2", year: 2015, repo: "EnzoVezzaro/kristyRepo",
    revision: "48378f0ba106d26535246ada5007d4b25d19a214",
    file: "css/main.css", start: 2566,
    note: "I put together a beauty blog for Kristy. Here’s a little time capsule from 2015, when flexbox still needed a WebKit prefix.",
    alt: "Kristy’s blog with a pink makeup carousel.",
    code: `.header .nav-home .link-nav {
  display: -webkit-flex;
  display: flex;
  -webkit-justify-content: flex-end;
          justify-content: flex-end; }
  .header .nav-home .link-nav .nav-items {
    font-family: Riesling;
    padding: 40px; }`,
  },
  {
    era: "Web2", year: 2015, repo: "EnzoVezzaro/Started-Kit",
    revision: "7e153c844578af2801b355f233f37bfdaaee6c61",
    file: "app/jadeFiles/_includes/home-page.jade", start: 8,
    note: "I kept wiring up the same tools for each site, so I bundled Jade, Sass and Gulp into a starter kit.",
    alt: "The starter kit download page with a gear pattern.",
    code: `h3 Features  <i class="fa fa-rocket"></i>
ul.features
  li Browserify + ES6 (babelify)
  li Jade Templating Language
  li CSS pre-processor (Sass)
  li CSS Autoprefixing
  li Sourcemaps for CSS and JavaScript
  li Built-in preview server with BrowserSync
  li Image optimization
  li Wire-up dependencies installed with Bower`,
  },
  {
    era: "Web2", year: 2015, repo: "EnzoVezzaro/90-s-Consoles",
    revision: "f6d6561638506ba1f2e7a2b078891720c30326ef",
    file: "index.html", start: 33,
    note: "I made this one for fun. Four controllers, four consoles I grew up with, and a little love for The Fresh Prince.",
    alt: "Four colorful strips with game controllers.",
    code: `<p>I was born in the 90's. </p>
<p>When "The Fresh Prince of Bel Air" was the coolest TV show ever. </p>
<p>When kids used to go outside to play ball. </p>
<p>When the only social network available were Latin Chat, Hi5 or MySpace...  </p>
<p>...and ( of course! ) the old, realible, immortal </p>
<p id="console">Consoles.</p>
<p>This is a website I made for Fun to show the 4 consoles that were part of my childhood...</p>
<p>...and I'm sure yours too! </p>`,
  },
  {
    era: "Web3", year: 2021, repo: "EnzoVezzaro/Urbn-Landing",
    revision: "1517572cf8c87fa407b9b483849efc79f985f0d1",
    file: "index.html", start: 93,
    note: "I built the landing page for Urbn, an NFT gallery. The first thing I wanted people to see was the art.",
    alt: "Urbn’s gallery landing page with a portrait in a yellow circle.",
    code: `<h1 class="h1-large">Now is the time to start selling your art online </h1>
<p class="p-large">Urbn is the leading online Art Gallery for NFTs assets.</p>
<a class="btn-solid-lg" href="store.html">Art Gallery</a>
<a class="btn-outline-lg page-scroll" href="#intro">Discover</a>`,
  },
  {
    era: "Web3", year: 2021, repo: "EnzoVezzaro/Urbn", title: "Urbn API",
    revision: "94035f51509cc8789717433dbea38dbe36e64221",
    file: "api/items/models/items.settings.json", start: 35,
    note: "Behind the gallery, I used Strapi to keep an artwork’s cover image separate from the file a buyer would get.",
    logo: "/img/night-build/archive/Urbn.png",
    alt: "The white Urbn wordmark from the gallery’s admin panel.",
    code: `"cover": {
  "model": "file",
  "via": "related",
  "allowedTypes": [
    "images"
  ],
  "plugin": "upload",
  "required": true,
  "pluginOptions": {}
},`,
  },
  {
    era: "Web3", year: 2023, repo: "Aletheia-Data/aletheia-sdk",
    revision: "2745043975ab84e0b95a0cff4e409b9c615ec91e",
    file: "examples/basicUsage.js", start: 32,
    note: "I wanted developers to be able to look up Dominican fuel prices with a single line of JavaScript. Here’s how that worked.",
    alt: "Aletheia SDK documentation and installation command.",
    code: `async function getFuelPrices() {
  try {
    const fuelPrices = await aletheiaSDK.opendata.fuelPrices('date', '2023-11-01');
    console.log('Fuel Prices:', fuelPrices);
  } catch (error) {
    console.error('Error retrieving fuel prices:', error);
  }
}`,
  },
  {
    era: "Web3", year: 2025, repo: "EnzoVezzaro/dominican-web3-tracker", title: "Web3 Tracker",
    revision: "8c00a895b4d0cddc05868d8472fae093de78c98c",
    file: "components/network-selector.tsx", start: 16,
    note: "I built a dashboard for Dominican tokens and digital art. This menu lets you switch networks without leaving the page.",
    alt: "Dominican Web3 Tracker’s GitHub README with the dashboard features and supported networks.",
    code: `export function NetworkSelector({
  onNetworkChange,
  currentNetwork = DEFAULT_NETWORK,
  showTestnets = false,
  className,
}: NetworkSelectorProps) {
  const [selectedNetwork, setSelectedNetwork] = useState(currentNetwork)

  const handleNetworkChange = (networkId: string) => {
    setSelectedNetwork(networkId)
    if (onNetworkChange) {
      onNetworkChange(networkId)
    }
  }`,
  },
  {
    era: "AI", year: 2026, repo: "EnzoVezzaro/proagents",
    revision: "a86237d441e0c8e22550ff7a8117d31af6048d6b",
    file: "src/adapters/index.ts", start: 33,
    note: "I wanted to take the same agent profile from one coding tool to another. ProAgents translates the profile for each tool.",
    alt: "ProAgents landing page for coding agent profiles.",
    code: `export type HarnessId =
  | "claude-code"
  | "codex"
  | "opencode"
  | "cursor"
  | "gemini-cli"
  | "copilot"
  | "openclaude"
  | "freebuff"
  | "generic-cli";`,
  },
  {
    era: "AI", year: 2026, repo: "EnzoVezzaro/hstack",
    revision: "7e296f3c32b1d6256bcd437b8e2f3b3665a2eddd",
    file: "scripts/orca-closeout/check.py", start: 10,
    note: "I turned my day-to-day workflow into reusable skills. This one checks that a workspace is safe to close.",
    image: "/img/night-build/h-stack-banner-small.webp",
    alt: "HSTACK project artwork.",
    code: `def workspace_blockers(result, path):
    if result.get("truncated") is not False:
        return ["incomplete Orca inventory"]
    rows = [r for r in result.get("worktrees", [])
            if r.get("path") and Path(r["path"]).resolve() == path]
    if len(rows) != 1:
        return ["workspace identity is missing or ambiguous"]
    row = rows[0]
    blocked = []`,
  },
  {
    era: "AI", year: 2026, repo: "EnzoVezzaro/agents-code-context", title: "Agent Code Context",
    revision: "8902a6dd11f3d354680c7ea7211660a825b9c250",
    file: "lib/commands/context.js", start: 22,
    note: "I built ACC so a coding agent could ask about one folder at a time. I can set how far it follows dependencies and how much text it gets back.",
    alt: "The Agent Code Context homepage with a diagram of packages and their dependencies.",
    code: `module.exports = {
  name: 'context',
  summary: 'Generate focused, progressive agent context for a path',
  usage: 'acc context <path> [--depth N] [--max-bytes N] [--include kinds] [--exclude kinds] [--json]',
  booleans: ['--json'],
  flags: {
    '--depth': { type: 'number' },
    '--max-bytes': { type: 'number' },
    '--include': { type: 'string' },
    '--exclude': { type: 'string' },
  },`,
  },
  {
    era: "AI", year: 2025, repo: "EnzoVezzaro/nano-edit-studio", title: "PhotoBanana",
    revision: "d9bc5a406f48695525ad95f5f01f6d0cd63e7f30",
    file: "src/components/HistoryPanel.tsx", start: 60,
    note: "I wanted to try several edits on the same photo and go back to a favorite. Each entry in the history opens that version again.",
    alt: "The PhotoBanana editor with its upload area and editing tools.",
    code: `{history.map((edit, index) => (
  <div
    key={edit.id}
    className={cn(
      "p-3 rounded-lg border transition-all cursor-pointer group",
      "border-border hover:border-primary/50 hover:bg-muted/50"
    )}
    onClick={() => onHistorySelect(edit)}
  >`,
  },
]
