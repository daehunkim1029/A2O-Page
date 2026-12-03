# A2O project page

Static site for the A2O project page. No build step: `index.html` plus `static/`.

## Preview locally

```bash
npx serve .          # or: npx http-server, or the VS Code "Live Server" extension
```

Open it through a local server rather than by double-clicking `index.html`. `python3 -m http.server` also
works for a quick look, but it does not support seeking in videos, so the chapter buttons under the videos
will restart the clip there. GitHub Pages does support it.

## Publish on GitHub Pages

1. Push this folder to a repository (`daehunkim1029/A2O-Page`).
2. Repository Settings → Pages → Source: "Deploy from a branch", branch `main`, folder `/ (root)`.
3. The page appears at `https://<org>.github.io/<repo>/`.

## Things to edit

| What | Where |
|---|---|
| Paper and code links | `LINKS` at the top of `static/js/main.js`. An empty string keeps the button in its "soon" state. |
| Authors, text, section order | `index.html` |
| Compare slider | the `#compare` block in `index.html`; the three left-side choices and their captions are `BEFORE` in `static/js/main.js` |
| Scene viewer | the `.io` panels in `index.html` (one per scene); captions are `VIEW_CAPTION` in `static/js/main.js` |
| Chart numbers | `CHARTS` in `static/js/main.js`; the full tables are plain HTML in `index.html` |
| Pipeline tour | `initPipeline` in `static/js/main.js` (`STAGE_MS` sets the pace). The four highlight zones are the `.pipe-zone` buttons in `index.html`; `--x` and `--w` are each block's left edge and width as a percentage of the figure. |
| BibTeX | `#bibtex` in `index.html` |
| Videos | `static/videos/`. Replace a file under the same name, or change the `<source>` in `index.html`. Chapter times are the `data-t` values (seconds) on the buttons under each video. |
| Colors and type | variables at the top of `static/css/style.css` |

## Files

```
index.html
static/css/style.css
static/js/main.js        voxel wordmark, compare slider, scene viewer, pipeline tour, charts, video chapters, tabs
static/images/           figures (WebP), video posters, lab logo
static/videos/           overview, walkthrough, alignment, flythrough, scale (H.264 MP4)
```
