# Hunt & Explore (web)

Static web/PWA copy of the Hunt & Explore SwiftUI app. Open the site in Safari on iPhone, then Share > Add to Home Screen.
Pure HTML/CSS/JS, no backend. Screens are the same sliced torn-paper image pieces and layout as the Xcode project (Dec 10, 2026 build, with the back arrow on every page except Home).

## Live map
The Hunt (Games) and Explore map screens show a live OpenStreetMap (Leaflet 1.9.4, `vendor/`). Tiles come straight from tile.openstreetmap.org, are re-coloured in the browser (blue water, tan land) and are never cached by the service worker. Location comes from the browser; if it is denied the map is centred on Towaco, NJ.

## Event mode
Games → Event opens Parents and Business events (party themes, photo clues, join approval, fence, leaderboard; or sponsored hunts with logo, branded pins, coupon reward and stats). Guests join with the 6-letter code or by scanning the event QR (`?join=CODE`). Data lives on the phone only (IndexedDB) behind `EventStore` in `event.js`; replace its methods with API calls to add a backend.
