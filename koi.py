"""Local setup for Koi New Tab. Helium's files are only opened for reading."""

import base64
import json
import os
import re
import shutil
import sqlite3
import sys
from contextlib import closing
from datetime import datetime
from pathlib import Path
from urllib.parse import urlsplit


ASSETS = Path(__file__).resolve().parent
PLACEHOLDER = '<script type="application/json" id="profile">{}</script>'
SEARCH_FALLBACK = {"name": "Brave Search",
                   "template": "https://search.brave.com/search?q={searchTerms}"}
MAX_LINKS = 12
WATCHED = ("Preferences", "Secure Preferences", "Bookmarks", "Favicons")


def helium_root():
    home = Path.home()
    if sys.platform == "win32":
        return Path(os.environ["LOCALAPPDATA"]) / "imput/Helium/User Data"
    if sys.platform == "darwin":
        base = home / "Library/Application Support"
        choices = [base / "net.imput.helium", base / "Helium", base / "imput/Helium"]
    else:
        base = Path(os.environ.get("XDG_CONFIG_HOME", home / ".config"))
        choices = [base / "net.imput.helium", base / "helium",
                   home / ".var/app/net.imput.helium/config/net.imput.helium"]
    return next((p for p in choices if (p / "Local State").is_file()), choices[0])


def discover(root):
    """Return real browser profiles, with the last one used first."""
    paths = [p for p in root.glob("*") if re.fullmatch(r"Default|Profile \d+", p.name)
             and not p.is_symlink() and (p / "Preferences").is_file()]
    last = "Default"
    try:
        state = json.loads((root / "Local State").read_bytes())
        last = state.get("profile", {}).get("last_used", last)
    except (OSError, ValueError):
        pass
    return sorted(paths, key=lambda p: (p.name != last, p.name))


def cached_icons(profile, links):
    # Helium keeps an exclusive lock. Use a short-lived, read-only SQLite view;
    # a missing or busy cache simply gives the link a locally drawn fallback.
    uri = (profile / "Favicons").as_uri() + "?mode=ro&immutable=1"
    try:
        with closing(sqlite3.connect(uri, uri=True)) as db:
            for link in links:
                parts = urlsplit(link["url"])
                origin = f"{parts.scheme}://{parts.netloc}/"
                www = f"{parts.scheme}://www.{parts.netloc}/"
                for key in dict.fromkeys([link["url"], parts._replace(fragment="").geturl(),
                                          origin, www]):
                    row = db.execute("""
                        SELECT b.image_data FROM icon_mapping m
                        JOIN favicon_bitmaps b ON m.icon_id = b.icon_id
                        WHERE m.page_url = ? AND length(b.image_data) BETWEEN 8 AND 131072
                        ORDER BY b.width DESC LIMIT 1
                    """, (key,)).fetchone()
                    if row and isinstance(row[0], bytes) and row[0].startswith(b"\x89PNG\r\n\x1a\n"):
                        link["icon"] = base64.b64encode(row[0]).decode("ascii")
                        break
    except sqlite3.Error:
        pass


def profile_name(profile, prefs):
    name = prefs.get("profile", {}).get("name", "")
    if not isinstance(name, str) or not name.strip():
        try:
            state = json.loads((profile.parent / "Local State").read_bytes())
            name = state["profile"]["info_cache"][profile.name]["name"]
        except (OSError, ValueError, KeyError):
            name = ""
    return name.strip() if isinstance(name, str) else ""


def read_json(path):
    try:
        return json.loads(path.read_bytes())
    except (OSError, ValueError):
        return {}


def safe_url(url):
    """Return split parts for a plain http(s) URL, or None."""
    if (not isinstance(url, str) or len(url) > 2048 or "\\" in url
            or not url.lower().startswith(("http://", "https://"))):
        return None
    try:
        parts = urlsplit(url)
    except ValueError:
        return None
    if not parts.hostname or parts.username is not None or parts.password is not None:
        return None
    return parts


def search_provider(prefs, secure):
    """Helium's default provider, as a template we can substitute safely."""
    sources = (
        prefs.get("default_search_provider_data", {}).get("mirrored_template_url_data"),
        secure.get("default_search_provider_data", {}).get("template_url_data"),
    )
    for data in sources:
        if not isinstance(data, dict):
            continue
        template = data.get("url")
        if (not isinstance(template, str) or "{searchTerms}" not in template
                or len(template) > 2048):
            continue
        parts = safe_url(template.replace("{searchTerms}", "koi"))
        if parts is None or parts.scheme != "https":
            continue
        name = data.get("short_name")
        return {"name": name.strip() if isinstance(name, str) and name.strip() else parts.hostname,
                "template": template}
    return dict(SEARCH_FALLBACK)


def bookmark_links(profile):
    """Top-level bookmark-bar bookmarks, plus one folder level."""
    roots = read_json(profile / "Bookmarks").get("roots", {})
    bar = roots.get("bookmark_bar") if isinstance(roots, dict) else None
    found = []

    def walk(node, depth):
        children = node.get("children") if isinstance(node, dict) else None
        if not isinstance(children, list):
            return
        for child in children:
            if not isinstance(child, dict):
                continue
            if child.get("type") == "url":
                found.append((child.get("name"), child.get("url")))
            elif child.get("type") == "folder" and depth < 1:
                walk(child, depth + 1)

    walk(bar, 0)
    return found


def read_profile(profile):
    prefs = json.loads((profile / "Preferences").read_bytes())
    secure = read_json(profile / "Secure Preferences")
    links, seen = [], set()

    def add(title, url, cap=None):
        parts = safe_url(url)
        if parts is None or (cap is not None and len(links) >= cap):
            return
        key = (parts.scheme, parts.netloc.lower(), parts.path.rstrip("/"), parts.query)
        if key in seen:
            return
        seen.add(key)
        links.append({"title": title.strip() if isinstance(title, str) and title.strip()
                      else parts.hostname, "url": url, "icon": ""})

    custom = prefs.get("custom_links", {}).get("list", [])
    for item in custom if isinstance(custom, list) else []:
        if isinstance(item, dict):
            add(item.get("title"), item.get("url"))
    # Bookmarks are extra icons; never hide shortcuts the user already curated.
    for title, url in bookmark_links(profile):
        add(title, url, MAX_LINKS)
    if links:
        cached_icons(profile, links)
    return {"name": profile_name(profile, prefs), "links": links,
            "search": search_provider(prefs, secure)}


def install(data, destination, *, backup=True):
    template = (ASSETS / "index.html").read_text(encoding="utf-8")
    if template.count(PLACEHOLDER) != 1:
        raise ValueError("Missing profile placeholder")
    # Inert JSON, never executable JS. A title containing </script> stays text.
    payload = json.dumps(data, ensure_ascii=False).replace("<", r"\u003c")
    html = template.replace(PLACEHOLDER, PLACEHOLDER.replace("{}", payload))
    files = {"index.html": html.encode("utf-8"), "pond.js": (ASSETS / "pond.js").read_bytes()}
    destination.mkdir(parents=True, exist_ok=True)
    if destination.resolve() == ASSETS:
        raise ValueError("Keep the source folder separate from the installed page.")
    page = destination / "index.html"
    if page.exists() and b'<canvas aria-hidden="true">' not in page.read_bytes():
        raise ValueError(f"Another page already exists in {destination}.")
    if not page.exists() and (destination / "pond.js").exists():
        raise ValueError(f"Another script already exists in {destination}.")
    changed = [name for name in files if not (destination / name).exists()
               or (destination / name).read_bytes() != files[name]]
    if backup and any((destination / name).exists() for name in changed):
        stamp = datetime.now().strftime("%Y%m%d-%H%M%S-%f")
        backup = destination.with_name(f"Koi-backup-{stamp}")
        backup.mkdir()
        for name in files:
            if (destination / name).exists():
                shutil.copy2(destination / name, backup / name)
    for name in reversed(changed):
        pending = destination / (name + ".tmp")
        pending.write_bytes(files[name])
        pending.replace(destination / name)
    return page


class ProfileSync:
    """Watch only the selected profile, for the lifetime of the setup window."""

    def __init__(self, directory):
        self.directory = directory
        self.profile = None
        self.modified = None
        self.data = None

    @staticmethod
    def stamp(profile):
        stamps = []
        for name in WATCHED:
            try:
                stamps.append((profile / name).stat().st_mtime_ns)
            except OSError:
                stamps.append(0)
        return tuple(stamps)

    def refresh(self, profile):
        stamp = self.stamp(profile)
        if self.profile == profile and self.modified == stamp:
            return False
        data = read_profile(profile)
        changed = self.profile != profile or self.data != data
        if changed:
            install(data, self.directory, backup=self.profile != profile)
        self.profile, self.modified, self.data = profile, stamp, data
        return changed


def main():
    import tkinter as tk
    from tkinter import filedialog, messagebox, ttk

    app = tk.Tk()
    app.title("Koi New Tab")
    app.configure(bg="#191919", padx=28, pady=22)
    app.resizable(False, False)
    app.withdraw()
    root = helium_root()
    profiles = discover(root)
    if not profiles:
        messagebox.showinfo("Find Helium", "Open chrome://version in Helium. In the next "
                            "window, select the folder shown under Profile Path.")
        chosen = filedialog.askdirectory(title="Choose your Helium profile")
        if not chosen:
            return
        profiles = [Path(chosen)]
        if not (profiles[0] / "Preferences").is_file():
            messagebox.showerror("Koi New Tab", "No Helium profile found in that folder.")
            return

    if sys.platform == "win32":
        destination = root.parent / "Koi"
    else:
        destination = Path.home() / "Koi New Tab"

    def label(text, size=11, color="#caccc6"):
        widget = tk.Label(app, text=text, fg=color, bg="#191919", justify="left",
                          font=("Georgia" if size > 14 else "TkDefaultFont", size))
        widget.pack(anchor="w", pady=4)
        return widget

    sync = ProfileSync(destination)

    def copy(text):
        app.clipboard_clear()
        app.clipboard_append(text)

    def import_page():
        try:
            sync.refresh(profiles[choice.current()])
        except (OSError, ValueError) as error:
            messagebox.showerror("Could not refresh Koi", f"{error}\nClose Helium and try again.")
            return
        copy((destination / "index.html").as_uri())
        status.configure(text="Page address copied. Paste it into Helium.", fg="#b7d9bc")

    def show_import():
        index = profiles.index(sync.profile)
        names[index] = f"{sync.data['name'] or 'Helium'}  ({sync.profile.name})"
        choice.configure(values=names)
        choice.current(index)
        count = len(sync.data["links"])
        status.configure(text=f"Imported {count} saved shortcut{'s' if count != 1 else ''}  ·  Ready to use",
                         fg="#b7d9bc")

    def watch():
        if sync.profile:
            try:
                if sync.refresh(sync.profile):
                    show_import()
            except (OSError, ValueError):
                # Chromium can replace Preferences during a read. Retry next time.
                pass
        app.after(5000, watch)

    def select(event=None):
        profile = profiles[choice.current()]
        try:
            sync.refresh(profile)
            show_import()
            page_button.configure(state="normal")
        except (OSError, ValueError):
            sync.profile = None
            status.configure(text="Could not read this profile. Close Helium and retry.", fg="#ecb087")
            page_button.configure(state="disabled")

    label("Your koi pond", 21, "#f6efe1")
    label("Helium profile", 10)
    names = []
    for p in profiles:
        try:
            prefs = json.loads((p / "Preferences").read_bytes())
            names.append(f"{profile_name(p, prefs) or 'Helium'}  ({p.name})")
        except (OSError, ValueError):
            names.append(p.name)
    choice = ttk.Combobox(app, state="readonly", values=names, width=43, font=("TkDefaultFont", 11))
    choice.pack(fill="x", pady=4)
    choice.bind("<<ComboboxSelected>>", select)
    status = label("Choose the profile you want to import.")
    if len(profiles) > 1:
        label("This page shows the selected profile in every Helium window.", 10, "#ecb087")
    def button(text, command):
        control = tk.Button(app, text=text, command=command, bg="#e8e4d9",
                            fg="#191919", relief="flat", pady=8, font=("TkDefaultFont", 11))
        control.pack(fill="x", pady=7)
        return control

    def copy_settings():
        copy("chrome://flags/#custom-ntp")
        status.configure(text="Settings address copied. Open it in Helium.", fg="#b7d9bc")

    label("1. Paste this in Helium’s address bar and press Enter.")
    button("Copy settings address", copy_settings)
    label("2. Paste this in the Custom New Tab Page box.")
    page_button = button("Copy page address", import_page)
    page_button.configure(state="disabled")
    label("3. Choose Enabled, then click Relaunch.")
    label("Already set up? Open a new tab. Koi refreshes while\nthis window is open. Reopen it anytime to sync.", 10)
    if len(profiles) == 1:
        choice.current(0)
        select()
    watch()
    app.deiconify()
    app.mainloop()


if __name__ == "__main__":
    main()
