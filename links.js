// Generic link finder. Injected only when you click the button.
// Reads the page's own code and lists outside links, hidden ones first.
async function findLinks() {
  const SKIP_HOSTS = /(^|\.)(x\.com|twitter\.com|w3\.org|schema\.org|googleapis\.com|gstatic\.com|googletagmanager\.com|google-analytics\.com|cloudflare\.com|cloudflareinsights\.com|jsdelivr\.net|unpkg\.com)$/i;
  const ASSET = /\.(png|jpe?g|gif|webp|avif|svg|ico|css|js|mjs|json|map|woff2?|ttf|mp4|webm|mp3)$/i;

  // The page's HTML plus any scripts served by the same site.
  const sources = [document.documentElement.outerHTML];
  const scripts = [...document.scripts].filter((s) => s.src && new URL(s.src).origin === location.origin);
  await Promise.all(scripts.map(async (s) => {
    try {
      sources.push(await (await fetch(s.src)).text());
    } catch {
      // Blocked by the page; skip this file.
    }
  }));
  let text = sources.join("\n").replace(/\\\//g, "/").replace(/&amp;/g, "&");

  // Some gates hide the link as base64 ("aHR0c..." is "http...").
  for (const [encoded] of text.matchAll(/aHR0c[A-Za-z0-9+/]{8,}={0,2}/g)) {
    try {
      text += "\n" + atob(encoded);
    } catch {
      // Not really base64.
    }
  }

  const onScreen = new Set(
    [...document.querySelectorAll("a[href]")]
      .filter((a) => a.checkVisibility({ visibilityProperty: true, opacityProperty: true }))
      .map((a) => a.href),
  );
  const inScripts = [...document.scripts].map((s) => s.textContent).join("\n").replace(/\\\//g, "/");

  const found = new Map();
  for (const [raw] of text.matchAll(/https?:\/\/[^\s"'`<>\\{}|^]+/g)) {
    let url;
    try {
      url = new URL(raw.replace(/[).,;:\]]+$/, ""));
    } catch {
      continue;
    }
    if (!url.hostname.includes(".") || SKIP_HOSTS.test(url.hostname) || ASSET.test(url.pathname)) continue;
    if (url.origin === location.origin && url.pathname === location.pathname) continue;
    const hidden = !onScreen.has(url.href);
    const score =
      (hidden ? 4 : 0) +
      (url.origin !== location.origin ? 2 : 0) +
      (inScripts.includes(url.href) ? 2 : 0) +
      (url.search || url.pathname.length > 1 ? 1 : 0);
    found.set(url.href, { url: url.href, hidden, score });
  }
  return [...found.values()].sort((a, b) => b.score - a.score).slice(0, 8);
}
