# Koi New Tab

A calm, minimal New Tab page for [Helium](https://helium.computer): a dark pond of drifting ASCII koi, lily pads, a quiet greeting, and a small search box with your favorite shortcuts.

No tracking, no analytics, and no network requests on load. It is plain HTML, CSS, and JavaScript, and it runs offline from a local file.

## Showcase

![Koi New Tab in Helium](showcase.gif)

## What you get

- A live ASCII koi pond drawn on a canvas.
- A greeting that changes every time you open a new tab, with a shared deck so it does not repeat back to back.
- A minimal search box (Brave Search by default).
- Small, text-free shortcut icons under the search box.
- A pause button for the animation, plus reduced-motion support.
- Click the pond to make ripples.

## Use it in Helium

### 1. Get the files

Download the ZIP from GitHub (**Code → Download ZIP**) and unpack it, or clone the repo:

```sh
git clone https://github.com/aliplfrh/koi-newtab.git
```

### 2. Put the folder somewhere permanent

Move the folder somewhere you will not delete by accident, for example:

- Windows: `C:\Users\<you>\AppData\Local\imput\Helium\Koi`
- macOS / Linux: `~/Helium/Koi` (any folder works)

Do not leave it in Downloads: Helium will keep pointing at this path.

### 3. Point Helium at the page

1. Open Helium and go to `chrome://flags/#custom-ntp`.
2. In the **Custom New Tab Page** field, paste the full file URL of `index.html`:

   ```
   file:///C:/Users/you/AppData/Local/imput/Helium/Koi/index.html
   ```

   Notes for the path:
   - Use forward slashes `/`, not backslashes `\`.
   - Replace spaces with `%20`.
   - On Linux and macOS, file names are case-sensitive.

3. Set the dropdown to **Enabled**.
4. Click **Relaunch**.

### 4. Open a new tab

Press **Ctrl + T** (or **Cmd + T** on macOS). The koi pond should appear.

The flag also applies in private windows, unless you set it to a `chrome://` page.

### Updating or turning it off

- **Update:** replace the files in the same folder. New tabs pick up the change; no relaunch needed.
- **Change shortcuts or your name:** edit the files, then open a new tab.
- **Turn it off:** set the flag back to **Disabled** (or clear the field) and relaunch Helium.
- **Moved the folder?** Update the flag value to the new path and relaunch.

### Troubleshooting

- **Blank page:** the path is probably wrong. Check that `index.html` exists at that exact location, that the URL starts with `file:///`, and that spaces are encoded as `%20`.
- **Still the old page:** relaunch Helium after changing the flag, and make sure no New Tab extension is overriding it.
- **No koi visible:** the animation may be paused. Click the pause/play button in the bottom-right corner.

## Make it yours

- **Your name:** open `pond.js` and change `const NAME = 'aliplfrh';` near the top.
- **Shortcuts:** edit the `<nav>` links in `index.html`, and drop your own icons in `icons/`.
- **Search engine:** change the form `action` in `index.html`.
- **Pond feel:** fish, lily pads, and ripples are tuned in `pond.js` in the `fish(...)` and `lily(...)` calls.

## Files

```
index.html    layout, styles, search box, shortcut links
pond.js       koi animation, ripples, greetings, pause control
icons/        shortcut favicons
showcase.gif  the demo above
```

## Privacy

The page makes no network requests on load. A request only happens when you submit a search, and it goes to the search engine you configured. The last greeting is stored in `localStorage` so it does not repeat across tabs.

## Notes

The shortcut icons are the favicons of the sites in the author's own setup. They are trademarks of their respective owners and are included only as personal shortcuts. Replace them with your own.
