# Hunt & Explore (web)

Static web/PWA copy of the Hunt & Explore SwiftUI app. Open the site in Safari on iPhone, then Share > Add to Home Screen.
Pure HTML/CSS/JS, no backend. Screens are the same sliced torn-paper image pieces and layout as the Xcode project (Dec 10, 2026 build, with the back arrow on every page except Home).

## Live map
The Hunt (Games) and Explore map screens show a live OpenStreetMap (Leaflet 1.9.4, `vendor/`). Tiles come straight from tile.openstreetmap.org, are re-coloured in the browser (blue water, tan land) and are never cached by the service worker. Location comes from the browser; if it is denied the map is centred on Towaco, NJ.
