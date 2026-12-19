# The World Game

A single-player fictional presidential strategy game in vanilla JavaScript. No npm packages, account, or model key are required for local play. Geographic borders are simplified, and the inclusion of any territory is a gameplay choice. Leaders, alignments, political conditions, city seats, economic estimates, and military strengths are simulated.

## Start a campaign

Open the game from [GitHub Pages](https://aarushhhs-tech.github.io/World_game/) or serve `docs` over HTTP: `python3 -m http.server 8000 --directory docs`.

- **Start new game · Senator** offers a fictional primary or an already-nominated ticket. **Direct presidency** opens the US map. **Custom world / sandbox** opens the president, government, country, seed, difficulty, scenario and starting mandate controls. The map remains hidden until you enter the campaign.
- The current autosave, three manual slots and a previous-campaign backup are browser-local. Download a **JSON backup** or export a save code to transfer across devices. Import only your own files. Campaigns autosave, but clearing browser storage can remove all local copies.
- Open the illustrated decision and resolve it before advancing time. Time starts paused; Settings can enable automatic months. The campaign can continue through successive elections or executive terms. Save validation supports extended mandates.
- Use More → **Executive ledger** for persistent actions, territorial treaty decisions, completed initiatives and foreign policy developments. More → Campaign rules selects realistic, sandbox or god mode. Difficulty Sandbox defaults to sandbox mode; other defaults are realistic.
- Choose a country or province on the map, switch between eight overlays, or use the search and zoom controls. Transferred regions use their new sovereign owner's map color and a flag marker. Temporary wartime occupation is separate from sovereignty and clears on settlement. Formation movements are abstract game-state transitions that take one game month; the map animates in-transit formations and shows stationary formations separately.
- Media / Pulse is a fictional media center with generated reactions, persistent likes, presidential posts, searchable campaign leaders and hide/show controls for both briefing and ticker. Six simulated TV channel labels have distinctive game commentary and segment switching; they are not actual broadcasts or claims about real outlet positions.
- Press / for the command bar, T for TV, O for the office, P to pause, Space to advance a month and Escape to close a panel. Display options include large text, reduced motion and color palettes.

## Executive commands and world simulation

The offline planner parses supported orders into **typed transactions**, previews them, validates them, and applies them when authorized. Unsupported creative orders become explicit policy reviews rather than inventing a result. Existing game actions remain available for military, political and other specialist screens. A server-connected model can optionally propose the same allowlisted transaction shapes for unusual civilian orders; no model output is executable JavaScript, and a narration alone does not change policy.

Try these examples:

- `Set income tax to 20% and raise healthcare to $14 billion`
- `Regulate the stock market` or `Nationalize Civic Bank`
- `Establish a renewable energy program with $30 billion`
- `Send $5 billion humanitarian aid to Canada`
- `Sign a trade agreement with Japan`
- `Sell Texas to Mexico for $2 trillion`
- `Review executive ledger`

A paid territorial transfer uses simulated regional GDP and population, purchaser reserves/debt, seller treasury, public approval, legislature, trade/market reaction and relations. Realistic and sandbox modes both require negotiations, hearings, a legislative majority and court review. God mode allows immediate transfers. Rejected transfers do not move the sale payment or territory. Political reactions and any transition funding still stand. Provincial GDP/population are approximated, not real-world forecasts. Original atlas indices remain stable to preserve saves. Regions purchased from a foreign atlas have ownership, map and economic effects but do not yet gain a complete native local-government panel.

Funded custom programs persist for a specified number of turns and affect appropriate national indicators; the planner models aggregate sectors, not every bespoke asset. Independent foreign countries make lightweight fiscal, stability, investment and trade decisions each month, alongside existing strategic rivals and crisis scenarios. The game uses a synthetic alternate-history world; military progress, borders, media responses and economic figures are fictional abstractions.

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

Edit the JSON files in data, then run `node content.cjs` to refresh the committed static bundles. Keep existing array positions stable because saves refer to IDs. New behavior and new technology effects require JavaScript rules. Run `node test.cjs`, `node executive-test.cjs`, `node director-test.cjs` and `node proxy-test.mjs`. The tests require no live API credentials. The first builds every inspector, checks overlays, both choices of all 65 authored decisions and 15 simulated campaigns through fixed turn targets including an extended term. The executive test covers priced territorial offers, acceptance/rejection, connected policies, market effects, initiatives, transit, independent foreign decisions and save compatibility. The others exercise the client contract, cache, validation, proxy quota and origin checks with mock responses.

The code separates campaign state, atlas and map, inspectors, policy, military, diplomacy, politics, international pressure, monthly director, command handling, scenes and rendering. Game screens are stylized SVG and CSS illustrations. City views and tactical maps illustrate simulation state and do not model real cities or military operations in detail.

## Credits

- Country and regional geometry, place data and shaded terrain based on [Natural Earth](https://www.naturalearthdata.com/), public domain. Some small territories are combined or represented by one administrative area.
- Flag sprite derived from [flag-icons](https://github.com/lipis/flag-icons). The MIT notice is included.
- Inter, Barlow Condensed and DM Mono are packaged locally with their respective Open Font License notices.


## Living World / Presidential Legacy edition

The campaign now evolves beyond any one administration. The lobby offers nine quick configuration presets, including global conflict, constitutional crisis, an unlimited sandbox, alternate-history alignments, economic recovery, and space research. Every scenario shares the persistent map and economy. Choose an ambition (statesman, executive ruler, superpower, economic giant, or open presidency) and change it through the Legacy dashboard. Ambitions have measurable milestones; completing one does not end the sandbox.

- **Government & elections:** five legislative caucuses with evolving support and seat allocation, vice-presidential appointment, regional governors, negotiations, autonomy votes, and a recorded term-by-term election history. In realistic mode, an electoral defeat transfers control to the fictional successor; the country's policies, institutions, treasury, map and historical archive persist. Sandbox play keeps the incumbent. The atlas is fixed; autonomy votes change self-government, not the number of playable countries.
- **National exchange:** 18 fictional companies across the six existing sectors. Regulation, nationalization, privatization, bailouts, share purchases and sales affect actual simulated state. The sovereign fund separates treasury transfers from its portfolio; prices, dividends and government share income evolve each month.
- **Living world:** independent foreign pacts, shifts in alignment, leadership changes, trade expansion or suspensions, global tension and abstract conflicts. Domestic crisis response windows interact with policy and national indicators.
- **Briefings & legacy:** six reporting desks, seven-factor legacy score, presidential speeches, election results, a newspaper, a campaign retrospective and the existing illustrated documentary. Campaign media is fictional and does not post to any real service.
- **Phone layout:** compact header, 2×3 national indicators, five primary bottom destinations, map and command input, full-height department sheets, touch-friendly dialogs, flexible card grids, and safe-area spacing. Every department is available under More. Phone layout is responsive; results may vary by device and browser.

New command examples: `Deposit $50 billion into the sovereign wealth fund and then invest $20 billion from the sovereign wealth fund in Prism Systems`, `Nationalize Prism Systems`, `Privatize Prism Systems`, `Set my goal to the statesman`, `Show presidential briefing`, `Show stock exchange`, and `Read newspaper`. Commands operate on fictional in-game state only. The offline command planner supports these typed operations; an optional user-configured AI gateway can propose the same validated operations. Arbitrary requests outside supported mechanics still require review.

Test with `node test.cjs`, `node executive-test.cjs`, `node governance-test.cjs`, `node director-test.cjs`, and `node proxy-test.mjs`.

## Senator-to-President / Contemporary Realistic Fiction edition

The main **Start new game · Senator** entry begins in a fictional 2028 US general election, with an optional three-round nomination contest. Select your fictional senator's name, age, state, and party (Democratic, Republican, Independent, Libertarian, or Green). Customize six issue positions, a manifesto and slogan, and choose a fictional vice-presidential running mate. Eight campaign rounds include fundraisers, rallies, legislative work, debates, interviews, public statements, campaign events, rest and organizing. All candidates, polls, voter preferences, campaign donations and outcomes are game-generated; none of these are real forecasts, real campaign advice, or real transactions.

The election uses the 538 electoral votes and 270 majority threshold from the [National Archives allocation for 2024 and 2028](https://www.archives.gov/electoral-college/allocation), with simplified simulated district splits in Maine and Nebraska. The displayed popular vote uses synthetic turnout counts based on congressional-seat weighting and seeded participation variation (not actual polling or turnout); a no-majority result uses a simplified state-delegation selection rather than a complete real constitutional procedure. All future fictional election cycles reuse the 2028 allocation. Election night progressively reveals 51 jurisdictions. Winning leads to a presidential inauguration, where the existing world map, economy, military, governing decisions and AI order engine unlock. Losing leaves the player in the Senate with the option to run again or return to the lobby. Campaign finances are separate from the national treasury; the campaign history, result, party, running mate and policy commitments carry into the presidency. A first-year review measures whether campaign promises have been enacted. Direct presidency and the original custom country/sandbox are still separate options.

The media center includes 12 original text-based channel marks for real news organization names, clearly marked fictional simulated coverage, separate links to real news sources, a campaign Pulse feed, and a dated officeholder reference for selected major nations from the [UN Protocol and Liaison Service list of 20 October 2026](https://www.un.org/dgacm/en/content/protocol/hshgnfa). Other nations and future leadership transitions use fictional officeholders. All generated opinions, broadcasts, decisions, simulations and outcomes are invented; no real journalist's statements or factual future events are represented. Nobody is endorsed or affiliated.

The election interface has a separate responsive campaign headquarters, accessible state selection, color-coded schematic map, campaign finance and action counters, platform designer, media and results panels. Campaign state persists in the same save system as the world simulator. Run `node career-test.cjs` for nomination, electoral votes, campaign funds, phase restrictions, election loss and victory, inauguration, old sandbox, and save/resume tests.

### Interactive game advisor
Avery Shaw is a fictional guide available from the main menu, nomination,
campaign trail, election night, and the president's world map. The bubble
provides step-by-step lessons, highlights controls, and offers safe navigation
shortcuts and a current-state briefing. It never executes gameplay orders.
Minimize, skip, reopen or restart the guide at any time; per-career-stage
lesson progress is stored in the campaign save. The responsive design keeps
the bubble nonmodal, with independent scrolling on small screens.
Run `node advisor-test.cjs` to check state, navigation and dialog lifecycle.

### Treaty desk and institutions
Try “Sell Texas to Mexico for $2 trillion” and authorize the proposal. Resolve mandatory decisions and advance a month. Open More → Treaty desk or the briefing to respond. The buyer may counter, refuse or borrow. You can accept, revise, seek financing, add a resident charter or withdraw. Three months of inaction on a counteroffer ends negotiations. The remaining reviews happen on subsequent months. “Accept their offer”, “make it $500 billion”, “protect residents” and “request financing” target the only active case, otherwise the desk opens for selection. This is a fictional procedure and simplified credit model. Old pending offers retain their original single-review rules.

Under-review proposals can be funded by sector through the Executive ledger. “Fund it $8 billion” opens the latest program for confirmation. Cabinet shortlists, oversight hearings, fictional foreign elections, and supply delays run in the existing campaign. In realistic mode an impeachment conviction hands the ongoing government to the vice president. Use the map expand control for a viewport-filling map, and the same control or Escape to return. Run `node mandate-test.cjs` for the new branch tests.

## The World Game · Calendar and fronts

Use Advance time to take an hour, day, week, or advance to the next month. Short steps stop for calls and at month boundaries. During monthly leaps staff handle routine calls. Budgets, elections, and deployments still settle by month. Space advances to the next month. The former Sovereign storage key stays in use for existing campaigns.

Select the war count on the map for field reports, front positions, and recent settlements. Hold preserves supply, Press consumes supply to gain ground, and Regroup trades momentum for recovery. At 65% exhaustion, approval falls. Each complete week is processed once regardless of the calendar controls used. These are fictional strategic abstractions.

Open Office to call leaders, model a tax rate, or bring a bill to a 100-seat simulated chamber. The cost of living panel tracks freight, housing and oil. Predictions are estimates. Commands that lack a modeled effect still require clarification or review.

Run node frontline-test.cjs for calendar, war, legislation and command regressions. Run node buttons-test.cjs for static button route coverage. The route test does not exercise every DOM state.

## Quick play · Blackout

Play a 72-hour grid emergency from the main menu. Nine decisions, one political favor and a limited emergency reserve determine whether you restore the grid with public trust and order intact. The skyline lights up with the grid. The white marks on the meters show the targets. Replays rotate through six combinations of circumstances.

The quick game uses a separate device save. Leaving for the main menu preserves your decisions. At the end, you can explicitly start a new US presidency with the result applied to approval, public order, cash and stability. This moves the active campaign to Previous campaign and replaces the previous backup. The regular JSON download covers your main campaign only.

Run `node blackout-test.cjs` to exercise all six scenarios. The main campaign now prioritizes unresolved decisions and summarizes outcomes in the briefing.
