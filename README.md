# Sovereign

A single-player fictional presidential strategy game in vanilla JavaScript. No npm packages, account, or model key are required for local play. Geographic borders are simplified, and the inclusion of any territory is a gameplay choice. Leaders, alignments, political conditions, city seats, economic estimates, and military strengths are simulated.

## Start a campaign

Open the game from the published site or serve the static folder over HTTP. In the GitHub repository that folder is `docs`. The managed site uses `dist` instead. Start a local test with `python3 -m http.server 8000 --directory docs` and open [localhost](http://localhost:8000/).

- The default presidency starts in the United States. Select the flag for Quick Start, a daily challenge or a custom president, government, country, seed, scenario and campaign length. Reach month 12 to unlock Orbital race.
- Open the illustrated decision, choose a response and use up to six orders. End Turn advances one month. A summit, emergency or additional decision can require a response before advancing. Timed scenes pause when closed.
- Try “Fire my defense minister”, “Declare a national holiday”, “Meet the leader of India”, “Buy tanks”, “Lower taxes”, “Visit California” or “Schedule a meeting with India and buy all their ice cream”. Unrecognized local requests go to a small policy review. Concrete actions require the corresponding game controls. War and nuclear launches have explicit confirmation screens.
- Click countries, use map search or zoom for regions. The eight overlays include satellite and trade routes. The ten active major powers have additional memory and threat behavior. Other countries use lighter simulation.
- More opens the full directory, including legislature, courts, research, intelligence, personal finances, factions, media, replay and reports. On narrow screens swipe the department bar and indicators horizontally. The office provides another route to these screens.
- Use / for the command bar, T for TV, O for the office, P to pause, Space to end a turn and Escape to close a panel. Settings includes sound, speech, volume, text size, reduced motion, color palette and automatic turns. Voices depend on the browser. F8 opens simulation diagnostics. Debug edits mark the score as a test.
- Autosaves and three manual slots are local to the current origin and browser. Export a code before switching devices or clearing browser data. Treat saves and exported intelligence logs as private, since they contain typed text. Only import your own saves. Undo keeps three order snapshots. Alternate history keeps the last twelve turn snapshots in this session. Local seeded runs are reproducible for the same order sequence. Claude responses are not deterministic.
- Fiscal balances are in billions. Personal wealth is in millions. Aim for local unrest under 26, supply above 35 and loyalty above 45. Unrest exceeding 84 can turn into civil war. Overseas deployments, pressure and cabinet turnover have lasting costs.

## GitHub Pages

In the repository open Settings, then Pages. Choose Deploy from a branch, select main and /docs, then Save. The committed game requires no build. Use the URL shown by Pages when the deployment succeeds. Only the public client is in the web root. See the [Pages publishing guide](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site).

## Optional Claude director

The playable default uses the local simulator. The optional example gateway runs separately from GitHub Pages. Model calls can incur charges. Use a server you control with Node 22 or newer. Supply ANTHROPIC_API_KEY through the hosting provider’s secret manager or a secure server environment. Never add a key to a game file, a repository variable exposed to builds, a URL, or the browser.

Set the following environment variables on the gateway host.

| Variable | Value |
| --- | --- |
| ANTHROPIC_API_KEY | Secret, server side only |
| CLAUDE_MODEL | A Messages API model ID enabled on your account |
| ALLOWED_ORIGIN | Exact game origin, such as https://aarushhhs-tech.github.io or http://localhost:8000, with no trailing slash or path |
| DAILY_LIMIT | Requests per UTC day per source IP, default 30 |
| PORT | Loopback port, default 8787 |
| TRUST_ONE_PROXY | Leave unset unless a single trusted reverse proxy overwrites X-Forwarded-For with the real visitor IP |

1. Run `node proxy.mjs` on the server. It binds to loopback. For remote access, terminate HTTPS at a reverse proxy on the same host and forward POST and OPTIONS for /command. Do not expose your secret or a server management port.
2. In Game settings, paste only the full gateway address, such as https://your-host.example/command, or http://127.0.0.1:8787/command for a local HTTP test. Clear the field to disconnect. The private site and GitHub Pages have different origins. Configure the one you use.
3. Check the intel meter after an order. The model receives compact fictional stats, recent actions, the current command, relevant conversation context and world memory. The game requests one world batch per advancing month and makes on-demand order or conversation calls. Failed, invalid, or slow responses fall back to local rules. The local archive retains the 80 most recent results and a summary.
4. The example uses process memory for daily limits. Restarting clears counters and shared IP addresses share a quota. For internet use, put authentication, persistent rate limits and a spending cap in front of this personal gateway. Origin checks alone do not authenticate clients. See the [Claude Messages API](https://platform.claude.com/docs/en/api/messages/create).

## Development and checks

Edit the JSON files in data, then run `node content.cjs` to refresh the committed static bundles. Keep existing array positions stable because saves refer to IDs. New behavior and new technology effects require JavaScript rules. Run `node test.cjs`, `node director-test.cjs` and `node proxy-test.mjs`. The tests require no live API credentials. The first builds every inspector, checks overlays, both choices of all 65 authored decisions and 15 simulated campaigns. The others exercise the client contract, cache, validation, proxy quota and origin checks with mock responses.

The code separates campaign state, atlas and map, inspectors, policy, military, diplomacy, politics, international pressure, monthly director, command handling, scenes and rendering. Game screens are stylized SVG and CSS illustrations. City views and tactical maps illustrate simulation state and do not model real cities or military operations in detail.

## Credits

- Country and regional geometry, place data and shaded terrain based on [Natural Earth](https://www.naturalearthdata.com/), public domain. Some small territories are combined or represented by one administrative area.
- Flag sprite derived from [flag-icons](https://github.com/lipis/flag-icons). The MIT notice is included.
- Inter, Barlow Condensed and DM Mono are packaged locally with their respective Open Font License notices.

