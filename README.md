# flare-web

The website for Flare, the personal safety app. Plain HTML, CSS and JavaScript with no build step.

## Run it

```sh
python3 -m http.server 8000
```

Open http://localhost:8000.

## Publish it

In the repository on GitHub, go to Settings, then Pages, and deploy from the root of the default branch.

## Release a beta

Create a release on this repository, tick "Set as a pre-release" and attach the APK. The download buttons find the newest release with an `.apk` and link straight to it. To use a different repository, change `REPO` in `beta.js` and the fallback links in `index.html`. The repository must be public or visitors can't download from it.

## Files

- `index.html`, `style.css`: the page
- `phone.js`: the 3D phone, using the copy of three.js 0.180.0 in `assets/vendor`. CSS holds it in place and scrolling turns it
- `sos.js`: the SOS button visitors can try. It never sends anything
- `beta.js`: the download buttons
- `assets/screens`: cropped screenshots from the app, using sample data
