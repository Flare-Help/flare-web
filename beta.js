// Points every download button at the newest release that has an APK.
// Pre-releases count, so publishing a beta on GitHub is all it takes.
// Until one exists (or if GitHub can't be reached) the buttons open the releases page.
const REPO = 'Flare-Help/flare-web';

fetch(`https://api.github.com/repos/${REPO}/releases`)
  .then(r => (r.ok ? r.json() : []))
  .then(releases => {
    for (const release of releases) {
      const apk = release.assets.find(a => a.name.toLowerCase().endsWith('.apk'));
      if (!apk) continue;
      document.querySelectorAll('[data-beta]').forEach(a => { a.href = apk.browser_download_url; });
      const mb = Math.round(apk.size / 1048576);
      document.querySelector('[data-beta-note]').textContent = `${release.name || 'Beta'}. Free for Android, ${mb}\u00a0MB`;
      return;
    }
  })
  .catch(() => {});
