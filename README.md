# Hunt & Explore (web)

Static web/PWA copy of the Hunt & Explore SwiftUI app. Open the site in Safari on iPhone, then Share > Add to Home Screen.
Pure HTML/CSS/JS, no backend. Screens are the same sliced torn-paper image pieces and layout as the Xcode project (Dec 10, 2026 build, with the back arrow on every page except Home).

## Live map
The Hunt (Games) and Explore map screens show a live OpenStreetMap (Leaflet 1.9.4, `vendor/`). Tiles come straight from tile.openstreetmap.org, are re-coloured in the browser (blue water, tan land) and are never cached by the service worker. Location comes from the browser; if it is denied the map is centred on Towaco, NJ.

## Event mode
Games → Event opens Parents and Business events (party themes, photo clues, join approval, fence, leaderboard; or sponsored hunts with logo, branded pins, coupon reward and stats). Guests join with the 6-letter code or by scanning the event QR (`?join=CODE`). Data lives on the phone only (IndexedDB) behind `EventStore` in `event.js`; replace its methods with API calls to add a backend.

## Shop (draft, not yet published)
- One scrolling Shop page: Characters (Pirate 250, Knight with Exotic Pass), Vehicles (Skateboard 250), Backgrounds (6 colours at 100 each, Classic Blue free, Gold with the pass), Exotic Pass ($3/mo, demo button only).
- Coins are capped at 1,000; new players start with 250. Everything is stored on the phone in `localStorage['hunt.shop']` through `ShopStore` in `shop.js` (swap for a backend later).
- The equipped character replaces the gold "you are here" dot on the Hunt and Explore maps. With the skateboard owned, a switch in the bottom-left corner of the map swaps to riding, and GPS speed over 10 mph switches automatically (back below 10 mph).
- 10 exotic northern-NJ locations are shown as pins on Explore, locked unless the pass is active; check-in (within 300 m) pays their coins, +50% with the pass.
- Character art drafts: `img/shop/*-optionA*` (chibi, default) and `*-optionB*` (classic). Add `?art=B` to the URL to preview option B.
