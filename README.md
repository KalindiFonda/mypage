# kalindifonda.com

Kalindi Fonda's professional site, hosted on GitHub Pages (`CNAME` points to kalindifonda.com).
Plain static HTML, CSS and JavaScript: no build step, no framework. A push to `master` publishes it.

## Files

- `index.html`, `index.css`: the page
- `particles.js`: the fish in the background, and the sunset that scrolls into the sea
- `sunset.jpg`: the background photo
- `logos/`, `photos/`: pictures used on the page

`archive/` (earlier versions of the page), `ai/` and `transfer/` are local working folders. They are
ignored by git and never published.

## Develop

    python3 -m http.server 8000

then open http://127.0.0.1:8000. Adding `?fun=dots`, `?fun=fish` or `?fun=off` to the address switches
the background (see the top of `particles.js`).

## The newsletter form

The bar at the bottom posts to Kit. The hidden tag says where a sign-up came from; `?source=...` on the
address picks another tag from the list in `index.html`.
