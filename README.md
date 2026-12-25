# flare-web

The website for Flare, the personal safety app. Plain HTML, CSS and JavaScript with no build step.

## Run it

```sh
python3 -m http.server 8000
```

Open http://localhost:8000. Opening `index.html` directly from disk won't load the 3D phone.

## Publish it

In the repository on GitHub, go to Settings, then Pages, and deploy from the root of the default branch.

## Release a beta

Create a release on this repository, tick "Set as a pre-release" and attach the APK. The download buttons find the newest release with an `.apk` and link straight to it. To use a different repository, change `REPO` in `beta.js` and the fallback links in `index.html`. The repository must be public or visitors can't download from it.

## Files

- `index.html`, `style.css`: the page
- `motion.js`: smooth scrolling and scroll animations, using GSAP 3 (its standard no-charge licence)
- `phone.js`: the 3D phone, using the copy of three.js 0.180.0 in `assets/vendor`
- `smoke.js`: the burning flare behind the phone, drawn in code
- `beta.js`: the download buttons
