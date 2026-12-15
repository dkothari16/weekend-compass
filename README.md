# Weekend Compass 2.1 — Smart Itinerary Planner

A Pune outing planner with curated guides and a personal itinerary editor. No account, API keys or external services are needed to run it.

## Quick start

Open the project folder in VS Code. Use Node 24 and run `npm ci` followed by `npm start`. Visit http://127.0.0.1:5210/ for the full version. After building, use Live Server on `dist/index.html`. Static previews omit the Node and SQLite poll service.

## Finding your way around

- **Home** starts with Pune, five hours, ₹2,000 and four people. Edit these before Search or Surprise me. Search opens the smart planner. Surprise me selects a random match with complete estimates when available. The homepage shelves are curated independently.
- **Smart planner** considers 22 Pune guides, three shorter walks, five free visits and 42 café visits. Use a neighbourhood or leave the area blank. Try Camp with Food, four people, 300 minutes and ₹2,000. Combine interests to require every selected interest. Trips with unknown costs are separate from complete matches. Select Pune Station for day trips that start there.
- **Edit trip** lets you insert or replace stops. Café break prioritises the same neighbourhood, without checking actual distances. Café prices use half the listed estimate for two per person. Enter travel times for changed connections and review fares. Suggestions can reduce a cost or duration without fully resolving an overrun.
- **Discover** covers 22 Pune-area itineraries. Use the mood chips, text search and filters, or open the café guide for 42 food stops. A plus sign means the estimate is incomplete. Prices and travel times are illustrative. Guide totals are for four. Area photos and food examples are labelled. A pin marks a stop without matching photography.
- **Quick plans & voting** offers group estimates, individual estimates and single-device voting on the local Node server. Open a guide and select Customise Plan to make an editable copy.
- **Saved** opens My Weekends. This groups personal itineraries, bookmarked guides and generated plans. Data and theme choices are local to the browser origin. Different ports keep separate browser storage.
- Mobile navigation stays at the bottom. Swipe horizontally for more choices. The map, listing and source links open external sites.

## Design and testing

The planner in src/planner/smart.ts filters and ranks options from src/planner/catalog.ts. The editor uses src/planner/itinerary.ts for totals and timing. The React views are in src/ui/Smart.tsx and src/ui/Mine.tsx. The data is local and illustrative. No location permission or keys are needed.

Run `npm test` and `npm run build`. For browser tests run `npx playwright install chromium` then `npm run test:ui`. The 2.1 release passed 45 Node tests, 26 Chromium browser tests and the production build.

## Try the editor

1. Open Discover, select **Camp on a small budget** and choose **Customise Plan**. You can also start from a saved Discover favourite.
2. Edit the title in the photograph. The default date is the next Saturday (including today). The smart planner adjusts the Friday guide to the following Friday. The original end time and known group subtotal are editable starting limits, even when some prices are missing.
3. Set **Finish by** to 14:30 and **Group budget** to ₹1,600. Select **Edit** for Marz-O-Rin, set the visit to 45 minutes and the next walk to 20 minutes. Expect a 13:25 finish and ₹600 left for four.
4. Move or remove stops. New travel legs show TBD until you fill them in. **Undo** reverses the last input change, including a reset. **Reset** restores the guide with default limits and date. Saving updates the personal copy.
5. Use **Saved → My Itineraries** to edit, duplicate, rename, delete or copy the current itinerary. Copy for WhatsApp writes plain text to your clipboard or opens a selectable fallback. Nothing is sent automatically.

## Calculation rules and limitations

- Entry and food totals are divided by four to get estimated rates per person. Transport and other expenses apply to the whole group. Reconfirm paid travel after changing the group size or route. Check the source's warnings, including GST. Blank expenses mean unknown. Enter zero only when you have confirmed there is no charge.
- Missing travel times make downstream arrivals unknown. The summary then gives a lower bound. Red means even the known values exceed a limit. Amber means incomplete information, at most 15 minutes spare or at most 10% of the budget left. Green means estimated headroom. No live routing, fares, availability or time-zone adjustment. The finish limit must be on the same day.
- Per-stop guide prices are references, not additional charges. Removing a food stop clears a shared food estimate for review or sets food to zero when none remain. Removing a potential admission stop clears a nonzero entry estimate. Check extras and the original guide notes after editing. Only matching photos are used. Pins mark stops without an image, and food examples and area views are labelled.
- Personal copies use `weekend-compass.itineraries.v2` in localStorage. The app reads v1 copies until the first v2 save or deletion. They depend on the original guide IDs and stop order. Use one editing tab at a time. Clearing browser data removes copies. Only saved changes persist. Reset and undo history is session-only. Group voting remains available for generated Planner options.
- The original guide data and existing browser storage keys are preserved. Browser tests open the relevant navigation item from Home.

## Make It Mine editor files

Updated README.md, src/ui/App.tsx, src/ui/Discover.tsx, src/ui/CopyPlan.tsx and tests/api.test.mjs.

Added src/planner/itinerary.ts for time and cost calculations, src/ui/Mine.tsx for the editor and library, src/ui/mineStorage.ts for persistence, src/ui/mine.css, tests/itinerary.test.mjs and tests/browser/mine.spec.mjs.

## Original app and setup


A mobile-friendly outing planner built with React, Vite, TypeScript and plain CSS. Discover includes 22 Pune-area outings and 42 food stops. Planner builds custom plans from a separate set of six Pune locations. Source, photographer and license links appear under Photo credits. All prices and travel times are illustrative. The student cover is an AI-generated collage. The app bundles its fonts and icons for local use.

## Explore Pune

Open **Discover** to search trips, filter by cost or duration, save outings, and browse the café guide. Trip estimates assume four people. A plus sign means a cost is unknown. Confirm hours and prices with the linked sources before going. Discovery bookmarks store trip IDs locally, separately from Planner bookmarks.

The guide lives in `src/data/discovery.json`. Gallery captions and image IDs are in `src/data/gallery.json`, with Wikimedia Commons credits in `src/data/photos.json`. Photos are bundled under `public/photos`. The science park trip shows the Chinchwad area. Food ideas are illustrative and historical photos may differ from current venues.

## Run the full app with group voting

Open the project folder in VS Code with Node.js 24 installed. In Terminal → New Terminal run the following commands.

```sh
npm ci
npm start
```

Open http://127.0.0.1:5210/ and keep the terminal running. Press Ctrl+C to stop. Start again with `npm start` after editing. If the ZIP already has dist, `node server/start.mjs` runs that build directly on Node 24.

1. Open **Planner**. Choose Pune, All plans and at least two people. Ensure at least two plans fit.
2. Choose **Start a vote**. Each person taps one plan, then passes the device to the next person. The app counts turns on trust and has no identity checks.
3. After the last turn, see the winner or ties. Select a result to open its breakdown. **Last poll** resumes the most recent poll in this tab after a refresh if session storage is available. A new poll replaces that shortcut.

The local Node server in server/start.mjs serves the build and enables voting. Live Server, Vite dev and preview provide the standalone planner only. Bookmarks and themes are separate per browser origin, including the port.

### Local API and privacy

server/api.mjs uses Node's built-in SQLite and the same planner as the frontend. GET `/api/places` returns Pune demo places. POST `/api/plans` accepts planner inputs as JSON. POST `/api/polls` takes those same inputs and recalculates eligible options. GET `/api/polls/{id}` resumes a poll. POST to that URL with the current zero-based turn and choice to vote. Stale turns return HTTP 409. The server hides counts until the last vote.

Only starting a vote sends the current filters to the local server in the UI. SQLite stores the generated plans, group size, turn, totals, random ID and expiration in .local/polls.sqlite. Polls expire after 24 hours and expired rows are removed on the next API request. The browser stores the last ID in session storage. There are no voter names or raw search fields in the database. This is a single-device demo with no authentication. Keep it on loopback.

## Open the bundled copy with VS Code Live Server

1. Open the folder containing package.json in VS Code. For a GitHub checkout, run `npm ci` and `npm run build` first to create dist.
2. Open Extensions and install Live Server by Ritwick Dey.
3. In Explorer, expand dist, right-click its index.html and select Open with Live Server. The browser opens the ready-built app, including the local photos. Voting requires the full app above.

To change the app, edit files in src. With Node.js 24 or newer installed, open Terminal → New Terminal in VS Code. Run `npm ci` once, then `npm run build` after editing to refresh dist. Reload the browser. For automatic updates while editing, run `npm run dev` and open its printed local address.

## Run locally

Install Node.js 24 or newer. From the folder containing package.json, run:

```sh
npm ci
npm run dev
```

Open the local address printed by Vite. Run these commands separately to check the planner, create a production build, or serve that build locally:

```sh
npm test
npm run build
npm run preview
```

The build type-checks the source and writes the static site to `dist/`. No environment variables, API keys or accounts are required.

## Make a plan with friends

- Tap **Edit filters** or the sliders icon. Use the plus and minus controls to set your group size, including yourself.
- **1-hour break** sets a 60-minute limit. **₹100 each** sets the group budget using the current headcount. Tap it again after changing the group size to recalculate. **Free plans** sets the budget to ₹0. Each shortcut keeps the other limits.
- Select **Surprise me** for a random matching outing. **Pick another plan** appears when there are alternatives.
- Select **Copy plan** in the itinerary to paste the stops, time and estimated split into a group chat. If clipboard access is unavailable, the app displays selectable text.
- The planner uses the full group total for the budget check. It shows equal shares rounded to two decimal places.

## Try a boundary case

Choose Heritage under Plans for you. Open Edit filters and set Pune, Walking, two people, 90 minutes and ₹130. Shaniwar Wada and Lal Mahal take 40 and 35 minutes, with a 15-minute walk. Their demo entry fees are ₹25 and ₹40 per person, so two people use the entire budget. Change the time to 89 minutes to see a one-stop alternative. A ₹0 budget can still find Saras Baug with the Outdoors preference.

Activity chips and numeric fields update matching routes as you edit. View itineraries moves keyboard focus to the results. The moon/sun switch in the header changes the theme. The first visit follows the device appearance, and a manual choice is remembered in this browser.

The bookmark on a card adds it to Saved plans. Press it again to remove it. Select View plan to see each stop, the group bill, travel assumptions and the selection reason. Tap a card photo to see the next stop.

## How the code fits together

| File                   | Responsibility                                                                |
| ---------------------- | ----------------------------------------------------------------------------- |
| src/data/pune.json     | Demo places in suggested visiting order, with per-person entry and food costs |
| src/data/provider.ts   | Asynchronous interface that supplies places to the app                        |
| src/planner/planner.ts | Input validation, group pricing, travel estimates and route selection         |
| src/ui/App.tsx         | Navigation, saved plans, results and empty states                             |
| src/ui/Filters.tsx     | Activity filters, student shortcuts and input validation                      |
| src/ui/CopyPlan.tsx    | Group chat text and clipboard fallback                                        |
| src/ui/PlanCard.tsx    | Itinerary details, assumptions and bookmark controls                          |
| src/ui/saved.ts        | Browser-local bookmarks, with validation when reading                         |
| src/ui/style.css       | Responsive layout, typography and focus styles                                |
| tests/planner.test.mjs | Planner checks using the Node.js test runner                                  |

The planner is a plain function. It receives places and inputs, matches city or area and activity, and checks each neighbourhood route against both limits. It considers the first two stops together, then individual stops in dataset order. It returns one fitting option per route, with two-stop plans first and dataset order breaking ties, capped at three.

To add another city, provide records with distinct place IDs and a shared route name for nearby stops. For a real service, implement PlaceProvider.listPlaces() using your own backend and validate the response there. Keep vendor credentials on that server. Review the demo-specific UI copy, travel model and saved-plan version when changing providers.

## Quick plans scope and privacy

- The demo recognizes Pune, Old City, Saras Baug and Deccan, ignoring case. A blank location uses Pune. Other cities currently return an empty state.
- Time and budget cover the first stop through the last. Getting there and returning home are extra. The demo omits opening hours, queues, traffic and live fares.
- Walking uses 15 minutes per leg, bus uses 20 minutes and ₹15 per person, and auto-rickshaw uses 10 minutes and ₹60 for each group of up to three passengers per leg.
- Searches stay in memory. The app never requests device coordinates. Saving writes only demo stop IDs, group size and transport mode to localStorage. Saved totals use the installed dataset when reopened. Clearing browser site data removes saved plans.
- Bookmarks stay in the browser. Group voting uses the optional local server described above.

## Bookmarks and compatibility

Each bookmark change merges with the latest browser data. Tabs receive storage updates and use Web Locks when available. Unrecognised entries stay in storage. Before replacing unreadable bookmark data, the app saves the exact original text under a separate backup key and displays that key. If browser storage rejects the backup, the change stops. The six older fictional demo places are available only for reopening existing bookmarks. Saved cards show current estimates for the saved group and transport.

## Browser regression tests

Run `npm ci`, `npx playwright install chromium`, `npm test`, `npm run test:ui` and `npm run build`. Browser tests start a local Vite server on port 5197. They cover form errors, focus, live count text, provider failure, cross-tab bookmarks, theme storage and responsive layouts.
