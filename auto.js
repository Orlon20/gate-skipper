// Watches for a follow-to-unlock wall and asks for autopilot when one shows up.
(() => {
  const api = globalThis.browser ?? globalThis.chrome;
  const SOCIAL = /(^|\.)(x|twitter|facebook|instagram|youtube|tiktok|reddit|discord|telegram)\.(com|org|gg)$|^t\.me$/i;
  if (SOCIAL.test(location.hostname)) return;

  const shown = (el) => el.checkVisibility({ visibilityProperty: true, opacityProperty: true });
  // Wall wording, plus a post link box or a follow link. Both, to avoid false alarms.
  const looksLikeWall = () => {
    const roots = [document];
    for (const root of roots) {
      for (const el of root.querySelectorAll("*")) if (el.shadowRoot) roots.push(el.shadowRoot);
    }
    const all = (selector) => roots.flatMap((root) => [...root.querySelectorAll(selector)]);
    if (all('input[type="password"]').some(shown)) return false;
    const box = all("input").some((el) => shown(el) && /(x|twitter)\.com|tweet|post.{0,6}link/i.test(el.placeholder + " " + el.ariaLabel));
    const follow = all('a[href*="/intent/follow"], a[href*="/intent/retweet"]').some(shown);
    if (!box && !follow) return false;
    const words = roots.map((root) => (root.body ?? root).innerText ?? [...root.children].map((c) => c.innerText ?? "").join(" ")).join(" ");
    // Never enter a giveaway on someone's behalf.
    if (/\b(give-? ?aways?|sweepstakes?|raffle|prize draw|winners? (is|will|are)|win \$ ?\d|\$[\d,]+ (prize|giveaway))\b/i.test(document.title + " " + words)) return false;
    return /unlock|to continue|to access|paste .{0,20}link/i.test(words);
  };

  let tries = 0;
  let timer;
  let last = 0;
  const check = async () => {
    const { auto } = await api.storage.local.get({ auto: true });
    // Two tries per page, and never while one is still likely to be running.
    if (!auto || tries >= 2 || Date.now() - last < 25000 || !looksLikeWall()) return;
    tries++;
    last = Date.now();
    api.runtime.sendMessage("wall");
  };
  const soon = () => {
    clearTimeout(timer);
    timer = setTimeout(check, 700);
  };

  soon();
  // Some walls appear only after a click.
  addEventListener("click", soon, true);
})();
