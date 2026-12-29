// Automatic rules for known sites. Runs before the page's own scripts.
// Each entry holds the progress the site itself saves once you pass its gate.
const POST = "https://x.com/i/status/1000000000000000000"; // only the format is checked
const SITES = {
  "gamesforall.app": {
    storage: { "playmori.gate": "open" },
  },
  "plus.freevaults.xyz": {
    storage: { "plusatlas:access": "yes" },
  },
  "qwen3-8-uncensored.jrun.workers.dev": {
    prefix: "qwen3-8-uncensored:",
    storage: { ent: "1", step: "3", unlock: JSON.stringify([POST, true, true, true]) },
    hash: true, // the site also keeps progress in the address, which wins over storage
  },
};

const site = SITES[location.hostname];
if (site) {
  try {
    for (const [key, value] of Object.entries(site.storage)) {
      localStorage.setItem((site.prefix ?? "") + key, value);
    }
  } catch {
    // Storage is blocked for this site.
  }
  if (site.hash) {
    let saved = {};
    try {
      saved = JSON.parse(decodeURIComponent(location.hash.slice(1))) || {};
    } catch {
      // No saved progress in the address yet.
    }
    const next = JSON.stringify({ ...saved, ...site.storage });
    history.replaceState(history.state, "", "#" + encodeURIComponent(next));
  }
  // "?gate" forces the wall to show even when unlocked, so drop it.
  const url = new URL(location.href);
  if (url.searchParams.has("gate")) {
    url.searchParams.delete("gate");
    history.replaceState(history.state, "", url);
  }
}
