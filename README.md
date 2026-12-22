<div align="center">

# Koi New Tab

A quiet ASCII pond for [Helium](https://helium.computer), with your name and your shortcuts.

<img src="showcase.gif" alt="Animated koi swimming around a greeting, search bar and shortcut icons in Helium" width="920">

### [↓ Download Koi for Windows](https://github.com/aliplfrh/koi-newtab/releases/latest/download/Koi.exe)

Windows 10 & 11 · No coding · No browser extension

</div>

## Set up in Helium

<p align="center">
  <img src="tutorial.gif" width="920" alt="Copy the settings address from Koi, open it in Helium, then paste the page address into Custom New Tab Page and select Enabled.">
  <br>
  <a href="https://github.com/aliplfrh/koi-newtab/releases/download/v1.0.0/Koi-Tutorial.mp4">
</p>

1. **Open `Koi.exe`.** Koi finds your Helium name and saved shortcuts. If you have multiple profiles, pick one.
2. **Click “Copy settings address”.** Paste it into Helium’s address bar and press **Enter**.
3. **Go back to Koi and click “Copy page address”.** Paste it into the **Custom New Tab Page** box in Helium.
4. **Select Enabled → Relaunch.** Open a new tab with **Ctrl + T**. Your pond is ready.

> **Already using Koi?** Open the new `Koi.exe`, then open a new tab. If you installed the old version somewhere else, follow steps 2–4 once.

**Try the water.** Click the pond to make ripples. In the bottom-right corner, use the sliders to change your greeting or favorite links. The play or pause button controls the fish.

## FAQ

<details open>
<summary><b>Why does a new tab page need Python or an .exe?</b></summary>

The pond itself runs in Helium. A normal web page can't read your browser profile, so Koi uses a small helper to copy your name, shortcuts and icons into the page on your computer.

I chose Python because it has built-in tools for reading Helium’s files and building the setup window. [**koi.py**](koi.py) is the source code. **Koi.exe** bundles that code with Python so Windows users can just double-click it. **You only need one.**
</details>

<details>
<summary><b>Can I use the pond without running an app?</b></summary>

Yes. [Download the ZIP](https://github.com/aliplfrh/koi-newtab/archive/refs/heads/main.zip), extract it to a folder you’ll keep, and open `index.html` in Helium. Copy its address. In another tab, open `chrome://flags/#custom-ntp`, paste the address into **Custom New Tab Page**, choose **Enabled** and click **Relaunch**. You’ll get the pond without your profile name or shortcuts.
</details>

<details>
<summary><b>What does Koi read, and does anything leave my computer?</b></summary>

Koi reads Helium’s profile settings, bookmarks and icon cache. It saves your selected display name, shortcut titles, web addresses and icons locally. It doesn’t upload them or read your saved passwords. Searches go to the search provider set in Helium (Brave Search if none is set).

Helium uses one custom page across profiles, including private windows. Koi starts with the profile you picked. Restoring a backup changes the name and links in the browser profile where you restore it.
</details>

<details>
<summary><b>How do I back up Koi or move it to another PC?</b></summary>

1. Save any greeting changes first. Open the **sliders** in the bottom-right corner of a Koi tab and click **Backups → Export backup**.
2. Save `koi-backup.json` or look in your browser downloads. Copy the file to your other PC and [set up Koi](#set-up-in-helium) there.
3. In a Koi tab on that PC, open **sliders → Backups → Import backup** and select the file.
4. Check the name, link count, greeting and animation preference. Click **Restore backup** to replace your Koi settings and reload the tab, or **Cancel import** to keep your current settings.

The file contains your display name, visible links, greeting mode and messages, and pause preference. Keep it private: the file is plain text and links can contain personal information. Koi blocks common login parameters. If a link blocks export, replace it with the site’s public address. Only restore files you trust.

Search and cached site icons come from the destination PC. Koi respects its reduced-motion setting. To follow that PC’s name and shortcuts again, choose **Backups → Use Helium profile**. Your greeting and animation choices stay in place.
</details>

<details>
<summary><b>How do I change the greeting?</b></summary>

1. Open a new tab and click the **sliders** button next to the pause button in the bottom-right corner.
2. Pick one:
   - **Rotate through the greeting deck** — the full greeting deck that changes over time.
   - **Just the time of day** — only “Good morning.”, “Good afternoon.” or “Good evening.”.
   - **My own lines** — your own messages, one per line. Type `{name}` wherever your profile name should appear.
3. Click **Save**. Your choice is stored in Helium, so it stays after reopening Koi or updating it.
</details>

<details>
<summary><b>My greeting only says “Good morning” or is blank. What happened?</b></summary>

If every line in the greeting deck was deleted or edited away, older versions of Koi could show an empty heading or fall back to the time of day. Koi now shows a time-of-day line (“Good morning.”, “Good afternoon.” or “Good evening.”) instead of leaving the heading blank. Click the sliders button and pick a greeting mode to change it back. You don’t need to edit `pond.js`.
</details>

<details>
<summary><b>How do I change the search provider?</b></summary>

Koi automatically uses your Helium default search provider, so there is no separate Koi setting.

1. In Helium, open **Settings → Search engine**.
2. Choose your default provider.
3. Open a new tab and search as usual.

If Koi can’t read the provider from Helium’s profile, or it isn’t an HTTPS provider, it safely uses Brave Search.
</details>

<details>
<summary><b>How do I add, edit or remove a favorite link in Koi?</b></summary>

1. Click the **sliders** in the bottom-right corner of a Koi tab, then choose **Favorite links**.
2. Choose **Add link**. Enter a title and a full address such as `https://example.com`, then click **Save link**.
3. To edit a link, click its row, change the title or address and click **Save link**. To remove it, click **Remove → Remove link**.
4. Click **Done**. Hover over an icon to see its title.

You can do this with `Koi.exe` closed. Helium saves these changes locally for this Koi page. They survive updates at the same address. Clearing site data can erase them.
</details>

<details>
<summary><b>What happens to my original Helium shortcuts and bookmarks?</b></summary>

Editing an imported link makes a Koi copy and hides the original. Removing it only hides it in Koi. Your bookmarks and shortcuts in Helium stay intact. To bring a hidden site back, use **Add link** and enter its address again.

Koi shows your own links first, then Helium shortcuts, then bookmarks from the bookmark bar and its first level of folders. Koi fills up to 12 spots with Helium links and keeps all your existing shortcuts. Duplicate addresses appear once. A globe means there’s no saved icon for that address.
</details>

<details>
<summary><b>I added or changed bookmarks, but Koi still shows the old ones. What do I do?</b></summary>

- If `Koi.exe` is open, wait about five seconds and check again.
- If it isn’t open, open **Koi.exe**, then open a new tab in Helium.
- Downloading a newer `Koi.exe` doesn’t update the page by itself — run the newly downloaded `Koi.exe` once. It replaces the installed page and picks up your current bookmarks.
- If you installed an older copy in another folder, follow setup steps 2–4 once.
</details>

<details>
<summary><b>Why are the fish not moving?</b></summary>

Click the **play** button in the bottom-right corner. If it keeps starting paused every time you open a new tab, Windows animation effects are probably turned off — Helium tells Koi to respect that setting. In Windows, open **Settings → Accessibility → Visual effects** and turn on **Animation effects**.
</details>

<details>
<summary><b>Do I need to keep Koi open?</b></summary>

No. The pond keeps working after you close Koi. While the app is open, it checks for changes every five seconds. If you change your name, shortcuts, bookmarks or search provider later, open a new tab (or reopen Koi if it was closed).
</details>

<details>
<summary><b>How do I restore Helium’s original new tab?</b></summary>

Open `chrome://flags/#custom-ntp`, select **Disabled** and click **Relaunch**.
</details>

<details>
<summary><b>macOS, Linux or running from source</b></summary>

[Download the source ZIP](https://github.com/aliplfrh/koi-newtab/archive/refs/heads/main.zip), extract it, and run `koi.py` with Python 3.10+ and Tkinter. Follow steps 2–4 above. On Mac, open a tab with **⌘ + T**.

If Koi can't find Helium, open `chrome://version` and choose the folder listed under **Profile Path**. Opening the plain `index.html` directly gives you a generic pond without importing a profile.
</details>

## Running the tests

GitHub Actions runs these checks on Windows for pull requests to `main` and pushes to `main`. To run them locally, use Python 3.12 and Node.js 24 in the project folder. These tools are only needed for development.

```sh
python -m compileall -q koi.py tests
python -m unittest discover -s tests -v
npm ci --ignore-scripts
npm run lint
npm run browser:install
npm test
```

The browser tests use isolated profiles. To run them in Helium, set `KOI_BROWSER` to the full path of its executable and run `npm test` again. In Windows PowerShell, use `npm.cmd` if script execution is restricted.
