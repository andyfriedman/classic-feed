# Classic Feed for Facebook

Remember when Facebook was just your friends, newest posts first? Before all the ads, algorithms, automatic refreshes, and suggestions? **Classic Feed** is a browser extension for Chrome and Firefox that brings back the simpler feed of early Facebook, when it was fun to use without all the unwanted distractions.

![Illustration of a Facebook news feed in the style of 2010](docs/classic-feed-2010.png)

*An illustration of the 2010-era feed that inspired this extension, made with fictional people. It is not a screenshot of the extension.*

## What it does

- **Newest posts first:** opens Facebook's own chronological feed instead of the ranked one
- **Hides ads** and sponsored posts
- **Hides suggestions**, such as "People you may know" and posts from pages and groups you don't follow
- **Hides reels**, including reels your friends share
- **Folds group pile-ups:** 5 or more posts in a row from one group collapse under a single line
- **Stops auto-refresh**, so you keep your place when you come back to the tab
- **Shows all comments** when you open a post, instead of only the "most relevant" ones
- **Classic theme:** the blue bar, square profile pictures and flat posts

Click the extension's icon to turn any of these on or off.

## Install

| Browser | Supported |
|---|---|
| Chrome, and Chromium browsers such as Edge and Brave | Yes, version 111 or later |
| Firefox (desktop) | Yes, version 140 or later |
| Safari | No |

> **Note:** There is currently no extension for Safari.

### Chrome, Edge and Brave

1. Download `classic-feed-chrome-<version>.zip` from the [latest release](https://github.com/andyfriedman/classic-feed/releases/latest).
2. Unzip it somewhere you will keep it. The browser loads the extension from that folder, so don't delete it.
3. Open the extensions page: `chrome://extensions`, `edge://extensions` or `brave://extensions`.
4. Turn on **Developer mode**.
5. Click **Load unpacked** and choose the `classic-feed-chrome` folder.
6. Reload Facebook.

To update, replace the contents of that folder with the new version, then click the reload button on the extension's card.

### Firefox

The Firefox zip is not signed by Mozilla, and the standard version of Firefox only installs unsigned extensions temporarily.

**Standard Firefox (removed when you close the browser)**

1. Download `classic-feed-firefox-<version>.zip` from the [latest release](https://github.com/andyfriedman/classic-feed/releases/latest). You don't need to unzip it.
2. Open `about:debugging#/runtime/this-firefox`.
3. Click **Load Temporary Add-on…** and choose the zip file.
4. Reload Facebook.

**Firefox Developer Edition, Nightly or ESR (stays installed)**

1. Download the same zip file.
2. Open `about:config` and set `xpinstall.signatures.required` to `false`. This lets Firefox install any unsigned extension, so only install ones you trust.
3. Open `about:addons`, click the gear icon, then **Install Add-on From File…** and choose the zip file.
4. Reload Facebook.

If nothing changes on Facebook, open `about:addons`, select Classic Feed, and check on the **Permissions** tab that it can access facebook.com.

## Good to know

- It works on facebook.com on a computer, with Facebook set to English.
- Everything runs in your browser. The extension doesn't collect your data or send it anywhere. Your on/off settings are saved in the browser's own extension storage, which may sync between your devices if you use browser sync.
- When Facebook redesigns its pages, parts of this may need updating.

## Source code

The code is in [`chrome/`](chrome) and [`firefox/`](firefox). The two versions differ only in `manifest.json`. There is no build step, so you can load either folder directly.

---

Classic Feed is an independent project. It is not affiliated with or endorsed by Facebook or Meta.
