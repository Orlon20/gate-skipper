// Chromium loads this as a service worker, Firefox as a background script.
const api = globalThis.browser ?? globalThis.chrome;
if (globalThis.importScripts) importScripts("autopilot.js");

api.runtime.onMessage.addListener((message, sender) => {
  if (message !== "wall" || !sender.tab) return;
  api.scripting.executeScript({
    target: { tabId: sender.tab.id },
    world: "MAIN",
    func: autopilot,
  });
});
