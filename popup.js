const api = globalThis.browser ?? globalThis.chrome;
const $ = (selector) => document.querySelector(selector);
const status = $("#status");
const list = $("#links");

const activeTab = async () => (await api.tabs.query({ active: true, currentWindow: true }))[0];

async function inPage(func, world = "ISOLATED") {
  const tab = await activeTab();
  const [{ result }] = await api.scripting.executeScript({ target: { tabId: tab.id }, func, world });
  return result;
}

async function run(working, task) {
  const buttons = document.querySelectorAll("main > button, .tools button");
  buttons.forEach((button) => (button.disabled = true));
  list.replaceChildren();
  status.textContent = working;
  try {
    status.textContent = await task();
  } catch {
    status.textContent = "The browser doesn't allow changes to this page";
  }
  buttons.forEach((button) => (button.disabled = false));
}

// Everything shown here comes from the page, so it is only ever set as text.
function linkRow({ url, hidden }) {
  const { protocol, hostname, pathname, search, hash } = new URL(url);
  if (!/^https?:$/.test(protocol)) return null;
  const el = (tag, text) => Object.assign(document.createElement(tag), { textContent: text });

  const row = el("li", "");
  if (hidden) row.className = "hidden-link";
  const link = Object.assign(el("a", ""), { href: url, title: url, target: "_blank", rel: "noreferrer" });
  link.append(el("b", hostname), el("small", pathname + search + hash));
  const copy = Object.assign(el("button", "Copy"), { type: "button" });
  copy.onclick = async () => {
    await navigator.clipboard.writeText(url);
    copy.textContent = "Copied";
  };
  row.append(link, copy);
  return row;
}

async function showLinks() {
  const links = await inPage(findLinks);
  list.append(...links.map(linkRow).filter(Boolean));
  return links.length;
}

$("#auto").onclick = () =>
  run("Working through the steps…", async () => {
    const result = await inPage(autopilot, "MAIN");
    if (!result) return "Autopilot could not run on this page";
    if (result.refused) return result.refused;
    const count = result.steps.length;
    const found = await showLinks();
    const did = count ? `Pressed ${count} ${count === 1 ? "button" : "buttons"}` : "Found no steps. Click something locked so the wall shows, then press again";
    return found ? `${did}. White links were not on screen before` : did;
  });

$("#find").onclick = () =>
  run("Reading the page…", async () =>
    (await showLinks()) ? "White links are not on screen. Check before opening" : "No outside links in this page's code");

$("#unlock").onclick = () =>
  run("Looking for an overlay…", async () =>
    (await inPage(unlockPage)) ? "Done. Reload if the page looks broken" : "No overlay found");

activeTab().then((tab) => {
  if (tab?.url?.startsWith("http")) $("#host").textContent = new URL(tab.url).hostname;
});

api.storage.local.get({ auto: true }).then(({ auto }) => ($("#always").checked = auto));
$("#always").onchange = (event) => api.storage.local.set({ auto: event.target.checked });
