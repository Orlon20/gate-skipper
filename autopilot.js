// One-click unlock. Runs inside the page, only when you press the button.
// It walks the steps for you: fills in a post link, presses the follow and join
// buttons without opening them, skips the countdowns and presses Continue.
async function autopilot() {
  const BLOCKED_HOSTS = /(^|\.)(x|twitter|facebook|instagram|youtube|tiktok|reddit|discord|telegram)\.(com|org|gg)$|^t\.me$/i;
  const NEVER = /\b(buy|pay|checkout|order|purchase|delete|remove|sign ?(in|up|out)|log ?(in|out)|register|download|install|wallet|back|paste|copy|different|reset|cancel|close|premium)\b/i;
  const ADVANCE_FIRST = /^(continue|next|unlock|verify|done|i['’ ]?ve|i have|i )/i;
  const SOCIAL = /\b(follow|join|like|repost|retweet|subscribe|share|telegram|discord|youtube|whatsapp)\b/i;
  const ADVANCE = /\b(continue|next|unlock|verify|check|done|followed|joined|get (the )?link|claim|proceed|confirm|submit|reveal|start)\b/i;
  const SOCIAL_HREF = /(x|twitter)\.com\/intent\/|\/\/t\.me\/|discord\.gg\/|youtube\.com\//i;

  if (BLOCKED_HOSTS.test(location.hostname)) return { refused: "Not used on social sites" };
  const roots = () => {
    const found = [document];
    for (const root of found) {
      for (const el of root.querySelectorAll("*")) if (el.shadowRoot) found.push(el.shadowRoot);
    }
    return found;
  };
  const all = (selector) => roots().flatMap((root) => [...root.querySelectorAll(selector)]);
  const shown = (el) =>
    el.checkVisibility({ visibilityProperty: true, opacityProperty: true }) && el.getClientRects().length > 0;
  if (all('input[type="password"]').some(shown)) {
    return { refused: "This page asks for a password, so autopilot stays off" };
  }

  // Entering a draw without doing what it asks would be cheating the other entrants.
  const GIVEAWAY = /\b(give-? ?aways?|sweepstakes?|raffle|prize draw|winners? (is|will|are)|win \$ ?\d|\$[\d,]+ (prize|giveaway))\b/i;
  const wording = [document.title, ...roots().map((root) => (root.body ?? root).textContent)].join(" ");
  if (GIVEAWAY.test(wording)) return { refused: "This looks like a giveaway, so autopilot stays off" };

  const real = { now: Date.now, timeout: window.setTimeout, interval: window.setInterval, open: window.open };
  const sleep = (ms) => new Promise((done) => real.timeout.call(window, done, ms));
  let skew = 0;
  let hidden = false;

  // Fast forward countdowns and "come back in 5 seconds" checks.
  Date.now = () => real.now() + skew;
  window.setTimeout = (fn, ms, ...args) => real.timeout.call(window, fn, Math.min(ms || 0, 60), ...args);
  window.setInterval = (fn, ms, ...args) => real.interval.call(window, fn, Math.min(ms || 0, 100), ...args);

  // Keep follow buttons from opening tabs and forms from sending anything.
  window.open = () => ({ closed: false, focus() {}, close() {} });
  const stayHere = (event) => {
    const link = event.composedPath().find((node) => node.tagName === "A" && node.hasAttribute("href"));
    if (link && !link.getAttribute("href").startsWith("#")) event.preventDefault();
  };
  const noSubmit = (event) => event.preventDefault();
  addEventListener("click", stayHere, true);
  addEventListener("submit", noSubmit, true);
  Object.defineProperty(document, "hidden", { configurable: true, get: () => hidden });
  Object.defineProperty(document, "visibilityState", { configurable: true, get: () => (hidden ? "hidden" : "visible") });

  const leaveAndReturn = async () => {
    dispatchEvent(new Event("blur"));
    hidden = true;
    document.dispatchEvent(new Event("visibilitychange"));
    await sleep(80);
    skew += 20000;
    hidden = false;
    document.dispatchEvent(new Event("visibilitychange"));
    dispatchEvent(new Event("focus"));
    dispatchEvent(new Event("pageshow"));
  };

  const handle = () => {
    const html = document.documentElement.innerHTML;
    const match =
      html.match(/screen_name=(\w{1,15})/) ||
      html.match(/(?:x|twitter)\.com\/(?!intent|share|home|i\/)(\w{1,15})/);
    return match ? match[1] : "i";
  };

  // A real post link already in the page's code beats a made-up one.
  const realPost = (wanted) => {
    const code = document.documentElement.innerHTML.replace(/\\\//g, "/");
    const posts = [...code.matchAll(/(?:x|twitter)\.com\/(\w{1,15})\/status\/(\d{15,20})/g)]
      .filter(([, , id]) => !/0{8}|^123456789/.test(id));
    const match = posts.find(([, who]) => who.toLowerCase() === wanted.toLowerCase()) ?? posts[0];
    if (match) return `https://x.com/${match[1]}/status/${match[2]}`;
    // Some walls keep only the post's number, in an attribute.
    const id = code.match(/data-(?:post|post-id|tweet|tweet-id)="(\d{15,20})"/)?.[1];
    return id ? `https://x.com/${wanted}/status/${id}` : null;
  };

  const fillPostLink = () => {
    let filled = 0;
    for (const input of all('input:not([type]), input[type="text"], input[type="url"]')) {
      if (!shown(input) || input.value || input.disabled) continue;
      const about = [input.placeholder, input.ariaLabel, input.name, input.id, ...[...(input.labels ?? [])].map((l) => l.textContent)].join(" ");
      if (!/(x|twitter)\.com|twitter|tweet|status|post.{0,6}link|link.{0,12}post/i.test(about)) continue;
      const named = input.placeholder.match(/(?:x|twitter)\.com\/(\w{2,15})\//i)?.[1];
      const who = named && !/^user(name)?$/i.test(named) ? named : handle();
      const value = realPost(who) ?? `https://x.com/${who}/status/1800000000000000000`;
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(input, value);
      for (const type of ["input", "change", "paste", "keyup"]) input.dispatchEvent(new Event(type, { bubbles: true }));
      filled++;
    }
    return filled;
  };

  const label = (el) => (el.innerText || el.value || el.ariaLabel || "").replace(/\s+/g, " ").trim();
  const buttons = () => {
    const modal = all('dialog:modal, [aria-modal="true"]').filter(shown).pop();
    const inside = 'button, a, [role="button"], input[type="submit"], input[type="button"]';
    return (modal ? [...modal.querySelectorAll(inside)] : all(inside)).filter((el) => {
      const text = label(el);
      return text && text.length < 60 && !NEVER.test(text) && !el.disabled &&
        el.getAttribute("aria-disabled") !== "true" && !el.closest("header, footer, nav") && shown(el);
    });
  };
  const kind = (el) => {
    const text = label(el);
    if (ADVANCE_FIRST.test(text)) return "advance";
    if (SOCIAL.test(text) || SOCIAL_HREF.test(el.href ?? "")) return "social";
    // A link that leaves the page is where you end up, not a step to press.
    if (el.tagName === "A" && el.href && !el.getAttribute("href").startsWith("#")) return null;
    return ADVANCE.test(text) ? "advance" : null;
  };

  const presses = new Map();
  const steps = [];
  const press = (el) => {
    presses.set(el, (presses.get(el) ?? 0) + 1);
    steps.push(label(el));
    el.click();
  };

  try {
    const started = real.now();
    let idle = 0;
    for (let round = 0; round < 30 && idle < 4 && real.now() - started < 20000; round++) {
      let acted = fillPostLink() > 0;
      const all = buttons();
      const social = all.filter((el) => kind(el) === "social" && !presses.has(el));
      if (social.length) {
        social.forEach(press);
        await leaveAndReturn();
        acted = true;
      }
      const next = buttons().find((el) => kind(el) === "advance" && (presses.get(el) ?? 0) < 3);
      if (next) {
        press(next);
        skew += 20000;
        acted = true;
      }
      idle = acted ? 0 : idle + 1;
      await sleep(250);
    }
  } finally {
    Date.now = real.now;
    window.setTimeout = real.timeout;
    window.setInterval = real.interval;
    window.open = real.open;
    removeEventListener("click", stayHere, true);
    removeEventListener("submit", noSubmit, true);
    delete document.hidden;
    delete document.visibilityState;
  }
  return { steps };
}
