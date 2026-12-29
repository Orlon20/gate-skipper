// Generic unlocker for sites without a rule. Injected only when you click the button.
// Returns how many things it removed or revealed.
function unlockPage() {
  const WORDS = /\b(follow|subscribe|retweet|repost|share|like|join|unlock|post link|sign ?up|newsletter)\b/i;
  const area = (el) => {
    const r = el.getBoundingClientRect();
    return (r.width * r.height) / (innerWidth * innerHeight);
  };
  let count = 0;

  // 1. Pop-ups and full-screen covers that ask you to do something.
  for (const el of document.body.querySelectorAll("*")) {
    if (!el.isConnected) continue;
    const style = getComputedStyle(el);
    if (style.display === "none") continue;
    const isDialog = el.matches('dialog[open], [role="dialog"], [aria-modal="true"]');
    const isCover = (style.position === "fixed" || style.position === "sticky") && area(el) > 0.5;
    if ((isDialog || isCover) && WORDS.test(el.textContent)) {
      el.remove(); // removing (not closing) a <dialog> stops it from reopening itself
      count++;
    }
  }

  // 2. Scroll locks, blur and click blocking left behind by the wall.
  for (const el of [document.documentElement, document.body, ...document.body.querySelectorAll("*")]) {
    const style = getComputedStyle(el);
    const fix = (prop, value) => {
      el.style.setProperty(prop, value, "important");
      count++;
    };
    if (el === document.documentElement || el === document.body) {
      if (/hidden|clip/.test(style.overflowY)) fix("overflow-y", "auto");
      if (style.position === "fixed") fix("position", "static");
    }
    if (style.filter.includes("blur") && area(el) > 0.1) fix("filter", "none");
    if (style.pointerEvents === "none" && area(el) > 0.5 && el.textContent.trim().length > 200) fix("pointer-events", "auto");
    if (el.inert) {
      el.inert = false;
      count++;
    }
  }
  return count;
}
