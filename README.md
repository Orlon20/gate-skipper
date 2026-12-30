# Gate Skipper

A browser extension that skips "follow, like and repost to unlock" walls.

![Gate Skipper unlocking a follow wall with one click](demo.gif)

## Made by the team behind Orlon Code

[**Orlon Code**](https://orlon.org) is an AI coding app for Windows, Linux, Android and your browser.
Say what you want to build and watch it run beside the chat. Free to start.

- Website: [orlon.org](https://orlon.org)
- Try it in the browser: [code.orlon.org](https://code.orlon.org)
- Discord: [discord.gg/bqxTeepcnz](https://discord.gg/bqxTeepcnz)

## What it does

- **Automatic**: when a page looks like a follow-to-unlock wall, it unlocks it by itself
- **Unlock this page**: pastes the real post link if the page's code has one (otherwise a placeholder), presses the follow and join buttons without opening them, skips the countdowns and presses Continue
- **Find links**: reads the page's code and lists outside links, including ones not on screen yet
- **Remove overlay**: strips a pop-up or cover from content that already loaded
- **Site rules**: a few sites in `sites.js` unlock on load

## Install

Get a package from the Releases page, or clone this repo.

**Chrome, Brave, Edge, Helium and other Chromium browsers**

1. Unzip `gate-skipper-<version>-chromium.zip` somewhere you will keep it
2. Open `chrome://extensions` and turn on Developer mode
3. Press **Load unpacked** and pick that folder

**Firefox 128 or newer**

Open `about:debugging#/runtime/this-firefox`, press **Load Temporary Add-on** and pick the `.xpi`.
The package is not signed, so Firefox removes it on restart. Firefox has not been tested.

## Limits

Autopilot and automatic mode stay off on pages that look like giveaways, raffles or prize draws.
The check goes by wording, so it can miss one.

No extension can bypass every wall. If a server checks what you did before it sends the link,
or the page scrambles it, this will not get it.

Autopilot presses buttons on the page for you. It stays off on social sites and on pages with a
password field, but use it only on unlock pages.

## Permissions

It can read every site you visit, so that it can notice a wall and unlock it without a click. The check
runs on your machine. It collects nothing and sends nothing. Switch off **Unlock walls automatically**
in the popup to make it act only when you press a button.

## Add a site rule

Add an entry to `sites.js` and the site's address to `matches` in `manifest.json`.

## Build

```sh
./build.sh
```

## License

MIT
