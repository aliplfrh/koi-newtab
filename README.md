<div align="center">

# Koi New Tab

A quiet ASCII pond for [Helium](https://helium.computer), with your name and your shortcuts.

<img src="showcase.gif" alt="Animated koi swimming around a greeting, search bar and shortcut icons in Helium" width="920">

### [↓ Download Koi for Windows](https://github.com/aliplfrh/koi-newtab/releases/latest/download/Koi.exe)

Windows 10 & 11 · No coding · No browser extension

</div>

## Set up in Helium

1. **Open `Koi.exe`.** Koi finds your Helium name and saved shortcuts. If you have multiple profiles, pick one.
2. **Click “Copy settings address”.** Paste it into Helium’s address bar and press **Enter**.
3. **Go back to Koi and click “Copy page address”.** Paste it into the **Custom New Tab Page** box in Helium.
4. **Select Enabled → Relaunch.** Open a new tab with **Ctrl + T**. Your pond is ready.

> **Already using Koi?** Open the new `Koi.exe`, then open a new tab. If you installed the old version somewhere else, follow steps 2–4 once.

## Make it yours

**Changed your name or shortcuts?** Koi refreshes them while the app is open. You can close it and keep using your pond. Open it again whenever you want to sync.

**Try the water.** Click anywhere in the pond to make ripples. Use the bottom-right button to pause the fish.

<details>
<summary><b>What does Koi import?</b></summary>

Koi copies your selected profile’s display name, saved web shortcuts and cached icons into a local page. It doesn't upload them. Missing icons show a globe, and an empty shortcut list stays empty. Searches go to Brave Search when you submit them.

Helium uses one custom page across profiles, including private windows. They all show the profile you picked.
</details>

<details>
<summary><b>Missing shortcuts or want to go back?</b></summary>

Open `chrome://flags/#custom-ntp`, select **Disabled** and click **Relaunch**. That restores Helium’s original new tab. To change your shortcuts, edit them there, reopen Koi and repeat steps 2–4.
</details>

<details>
<summary><b>macOS, Linux or running from source</b></summary>

[Download the source ZIP](https://github.com/aliplfrh/koi-newtab/archive/refs/heads/main.zip), extract it, and run `koi.py` with Python 3.10+ and Tkinter. Follow steps 2–4 above. On Mac, open a tab with **⌘ + T**.

If Koi can't find Helium, open `chrome://version` and choose the folder listed under **Profile Path**. Opening the plain `index.html` directly gives you a generic pond without importing a profile.
</details>
