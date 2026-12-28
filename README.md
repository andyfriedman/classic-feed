# Classic Feed for Facebook

Remember when Facebook was just your friends and the newest posts appeared first? Before all the ads, algorithms, automatic refreshes, reels and suggestions. **Classic Feed** is a desktop browser extension for Chrome and Firefox that brings back the simpler feed of early Facebook, when it was fun to use without all the unwanted distractions.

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

| Desktop browser | Supported |
|---|---|
| Chrome, and Chromium browsers such as Edge and Brave | Yes, version 111 or later |
| Firefox | Yes, version 140 or later |
| Safari | No |

> **Note:** Classic Feed only works in desktop browsers, on a Windows, Mac or Linux computer. It doesn't work on phones or tablets, or in the Facebook app. There is also currently no extension for Safari.

### Chrome, Edge and Brave

1. Go to the [latest release](https://github.com/andyfriedman/classic-feed/releases/latest) page. Under **Assets**, click the file whose name starts with `classic-feed-chrome` to download it.
2. Find the downloaded zip file, usually in your **Downloads** folder, and unzip it (on Windows, right-click it and choose **Extract All…**; on a Mac, double-click it).
3. Move the unzipped `classic-feed-chrome` folder somewhere you will keep it, such as **Documents**. The browser runs the extension from this folder, so it will stop working if you move or delete the folder later.
4. Open a new tab, type the address for your browser in the address bar at the top, and press **Enter**:
   - Chrome: `chrome://extensions`
   - Edge: `edge://extensions`
   - Brave: `brave://extensions`
5. Turn on the **Developer mode** switch on that page.
6. Click the **Load unpacked** button that appears, then choose the `classic-feed-chrome` folder.
7. Open Facebook. If it was already open, reload the page.

To update, download and unzip the new version, and replace the files in your `classic-feed-chrome` folder with the new ones. Then go back to the extensions page from step 4, click the reload button (the circular arrow) on the Classic Feed card, and reload Facebook.

### Firefox

The Firefox version is signed by Mozilla, so it works in the regular version of Firefox and stays installed after you restart.

1. **Using Firefox**, go to the [latest release](https://github.com/andyfriedman/classic-feed/releases/latest) page. Under **Assets**, click the file whose name starts with `classic-feed-firefox` and ends in `.xpi`.
2. Firefox may offer to install it right away. If it says it prevented the site from installing software, click **Continue to Installation**.
3. Click **Add** when Firefox asks you to confirm.
4. Open Facebook. If it was already open, reload the page.

**If the file downloads instead of installing:**

1. Open a new tab, type `about:addons` in the address bar at the top, and press **Enter**. If you see a list of categories on the left, click **Extensions**.
2. Click the gear icon near the top of the page and choose **Install Add-on From File…**.
3. Choose the `.xpi` file you downloaded, usually in your **Downloads** folder, then continue from step 3 above.

**If nothing changes on Facebook:** type `about:addons` in the address bar and press **Enter**. Click **Extensions**, then **Classic Feed for Facebook**, then the **Permissions** tab, and make sure access to facebook.com is turned on.

To update, install the `.xpi` file from the newest release the same way. It replaces the old version.

## Good to know

- It works on facebook.com in a desktop browser, with Facebook set to English.
- Everything runs in your browser. The extension doesn't collect your data or send it anywhere. Your on/off settings are saved in the browser's own extension storage, which may sync between your devices if you use browser sync.
- When Facebook redesigns its pages, parts of this may need updating.

## Source code

The code is in [`chrome/`](chrome) and [`firefox/`](firefox). The two versions differ only in `manifest.json`. There is no build step, so you can load either folder directly.

---

Classic Feed is an independent project. It is not affiliated with or endorsed by Facebook or Meta.
