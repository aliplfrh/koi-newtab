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
  <a href="https://github.com/aliplfrh/koi-newtab/releases/download/v1.0.0/Koi-Tutorial.mp4">Download the 19-second tutorial · 1080p MP4</a>
</p>

1. **Open `Koi.exe`.** Koi finds your Helium name and saved shortcuts. If you have multiple profiles, pick one.
2. **Click “Copy settings address”.** Paste it into Helium’s address bar and press **Enter**.
3. **Go back to Koi and click “Copy page address”.** Paste it into the **Custom New Tab Page** box in Helium.
4. **Select Enabled → Relaunch.** Open a new tab with **Ctrl + T**. Your pond is ready.

> **Already using Koi?** Open the new `Koi.exe`, then open a new tab. If you installed the old version somewhere else, follow steps 2–4 once.

**Try the water.** Click the pond to make ripples. Use the bottom-right button to pause the fish.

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

Koi reads Helium’s profile settings and icon cache. It saves your selected display name, shortcut titles, web addresses and icons locally. It doesn’t upload them or read your saved passwords. Searches go to Brave Search when you submit them.

Helium uses one custom page across profiles, including private windows. They all show the profile you picked.
</details>

<details>
<summary><b>Do I need to keep Koi open?</b></summary>

No. The pond keeps working after you close Koi. While the app is open, it checks for changes every five seconds. If you change your name or shortcuts later, reopen Koi and open a new tab.
</details>

<details>
<summary><b>How do I edit my shortcuts or restore Helium’s original new tab?</b></summary>

Open `chrome://flags/#custom-ntp`, select **Disabled** and click **Relaunch**. To change your shortcuts, edit them on Helium’s original new tab, reopen Koi and repeat steps 2–4. Koi shows a globe when Helium has no saved icon for a site.
</details>

<details>
<summary><b>macOS, Linux or running from source</b></summary>

[Download the source ZIP](https://github.com/aliplfrh/koi-newtab/archive/refs/heads/main.zip), extract it, and run `koi.py` with Python 3.10+ and Tkinter. Follow steps 2–4 above. On Mac, open a tab with **⌘ + T**.

If Koi can't find Helium, open `chrome://version` and choose the folder listed under **Profile Path**. Opening the plain `index.html` directly gives you a generic pond without importing a profile.
</details>
