# Weekend Compass

A mobile-friendly outing planner built with React, Vite, TypeScript and plain CSS. Six real Pune locations have locally bundled photographs. Source, photographer and license links appear under Photo credits. All prices and travel times are illustrative.

## Open the bundled copy with VS Code Live Server

1. Extract the project zip and open the folder containing package.json in VS Code.
2. Open Extensions and install Live Server by Ritwick Dey.
3. In Explorer, expand dist, right-click its index.html and select Open with Live Server. The browser opens the ready-built app, including the local photos. This preview requires no npm commands.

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

## Try a boundary case

Open Customize your outing and choose Pune, Heritage, Walking, two people, 90 minutes and ₹130. Shaniwar Wada and Lal Mahal take 40 and 35 minutes, with a 15-minute walk. Their demo entry fees are ₹25 and ₹40 per person, so two people use the entire budget. Change the time to 89 minutes to see a one-stop alternative. A ₹0 budget can still find Saras Baug with the Outdoors preference.

Activity chips and numeric fields update matching routes as you edit. View itineraries moves keyboard focus to the results. The moon/sun switch in the header changes the theme. The first visit follows the device appearance, and a manual choice is remembered in this browser.

The bookmark on a card adds it to Saved plans. Press it again to remove it. Expand Itinerary details to see each stop, the group bill, travel assumptions and the selection reason.

## How the code fits together

| File                   | Responsibility                                                                |
| ---------------------- | ----------------------------------------------------------------------------- |
| src/data/pune.json     | Demo places in suggested visiting order, with per-person entry and food costs |
| src/data/provider.ts   | Asynchronous interface that supplies places to the app                        |
| src/planner/planner.ts | Input validation, group pricing, travel estimates and route selection         |
| src/ui/App.tsx         | Search form, validation feedback, results and empty states                    |
| src/ui/PlanCard.tsx    | Itinerary details, assumptions and bookmark controls                          |
| src/ui/saved.ts        | Browser-local bookmarks, with validation when reading                         |
| src/ui/style.css       | Responsive layout, typography and focus styles                                |
| tests/planner.test.mjs | Planner checks using the Node.js test runner                                  |

The planner is a plain function. It receives places and inputs, matches city or area and activity, and checks each neighbourhood route against both limits. It considers the first two stops together, then individual stops in dataset order. It returns one fitting option per route, with two-stop plans first and dataset order breaking ties, capped at three.

To add another city, provide records with distinct place IDs and a shared route name for nearby stops. For a real service, implement PlaceProvider.listPlaces() using your own backend and validate the response there. Keep vendor credentials on that server. Review the demo-specific UI copy, travel model and saved-plan version when changing providers.

## Scope and privacy

- The demo recognizes Pune, Old City, Saras Baug and Deccan, ignoring case. A blank location uses Pune. Other cities currently return an empty state.
- Time and budget cover the first stop through the last. Getting there and returning home are extra. The demo omits opening hours, queues, traffic and live fares.
- Walking uses 15 minutes per leg, bus uses 20 minutes and ₹15 per person, and auto-rickshaw uses 10 minutes and ₹60 for each group of up to three passengers per leg.
- Searches stay in memory. The app never requests device coordinates. Saving writes only demo stop IDs, group size and transport mode to localStorage. Saved totals use the installed dataset when reopened. Clearing browser site data removes saved plans.
- No account, server or device-to-device sync is involved.

## Bookmarks and compatibility

Each bookmark change merges with the latest browser data. Tabs receive storage updates and use Web Locks when available. Unrecognised entries stay in storage. Before replacing unreadable bookmark data, the app saves the exact original text under a separate backup key and displays that key. If browser storage rejects the backup, the change stops. The six older fictional demo places are available only for reopening existing bookmarks. Saved cards show current estimates for the saved group and transport.

## Browser regression tests

With desktop Google Chrome installed, run `npm ci`, `npm test`, `npm run test:ui` and `npm run build`. Browser tests start a local Vite server on port 5197. They cover form errors, focus, live count text, provider failure, cross-tab bookmarks, theme storage and responsive layouts.
