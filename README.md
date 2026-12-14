# Hunt & Explore (web)

Static web/PWA copy of the Hunt & Explore SwiftUI app. Open the site in Safari on iPhone, then Share > Add to Home Screen.
Pure HTML/CSS/JS, no backend. Screens are the same sliced torn-paper image pieces and layout as the Xcode project (Dec 10, 2026 build, with the back arrow on every page except Home).

## Live map
The Hunt (Games) and Explore map screens show a live OpenStreetMap (Leaflet 1.9.4, `vendor/`). Tiles come straight from tile.openstreetmap.org, are re-coloured in the browser (blue water, tan land) and are never cached by the service worker. Location comes from the browser; if it is denied the map is centred on Towaco, NJ.

## Event mode
Games → Event opens Parents and Business events (party themes, photo clues, join approval, fence, leaderboard; or sponsored hunts with logo, branded pins, coupon reward and stats). Guests join with the 6-letter code or by scanning the event QR (`?join=CODE`). Data lives on the phone only (IndexedDB) behind `EventStore` in `event.js`; replace its methods with API calls to add a backend.

## Shop
- One scrolling Shop page: demo Coin packs (500 $4.99, 1,200 $9.99, 2,500 $19.99, 6,500 $49.99; no payment taken), Characters (Pirate 250, Knight with Exotic Pass), Vehicles (Skateboard 250), Backgrounds (Classic Blue free, 6 colours at 100, Gold with the pass), Exotic Pass ($3/mo, demo button only).
- One tap on an item opens "Pay with coins" / "Stripe link" (Stripe is a demo: "Demo: real payments coming soon"). No Shop item may cost more than 1,000 coins; the coin balance itself has no cap.
- State is stored on the phone in `localStorage['hunt.shop']` through `ShopStore` in `shop.js` (swap for a backend later).
- The equipped character (classic cartoon art, `img/shop/*-optionB*`) replaces the gold "you are here" dot on the Hunt and Explore maps. With the skateboard owned, a switch in the map's bottom-left corner swaps to riding, and GPS speed over 10 mph switches automatically.
- 10 exotic northern-NJ locations appear as pins on the Explore map only for Exotic Pass holders (hidden entirely otherwise). Check-in needs to be within 100 m and pays the location's coins, +50% with the pass.
