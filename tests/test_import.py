import base64
import json
import sqlite3
import tempfile
import unittest
from pathlib import Path

from koi import ProfileSync, discover, install, read_profile


class ImportTest(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name) / "User Data"
        self.profile = self.root / "Profile 2"
        self.profile.mkdir(parents=True)
        (self.root / "Local State").write_text(json.dumps({"profile": {
            "last_used": "Profile 2", "info_cache": {"Default": {"name": "Home"},
            "Profile 2": {"name": "Work"}, "../Other": {"name": "Other"}}
        }}))
        self.save("Ana", [])

    def save(self, name, links):
        (self.profile / "Preferences").write_text(json.dumps({
            "profile": {"name": name}, "custom_links": {"list": links},
            "unrelated": "DO-NOT-COPY"
        }), encoding="utf-8")

    def test_profiles(self):
        default = self.root / "Default"
        default.mkdir()
        (default / "Preferences").write_text('{"profile":{"name":"Jane"}}')
        self.assertEqual([p.name for p in discover(self.root)], ["Profile 2", "Default"])
        self.assertEqual(read_profile(default)["name"], "Jane")
        self.assertEqual(read_profile(self.profile)["name"], "Ana")
        self.assertEqual(read_profile(self.profile)["links"], [])
        self.assertEqual(read_profile(self.profile)["search"]["name"], "Brave Search")

    def test_shortcuts_and_offline_icon_lookup(self):
        links = [{"url": "https://one.test/path#inbox", "title": "One"},
                 {"url": "javascript:alert(1)"}, {"url": "file:///local"},
                 {"url": "https://two.test/?a=2&b=3"}, {"url": None}]
        self.save("Júlia", links)
        png = b"\x89PNG\r\n\x1a\nsample"
        with sqlite3.connect(self.profile / "Favicons") as db:
            db.executescript("""
                CREATE TABLE icon_mapping(page_url,icon_id);
                CREATE TABLE favicon_bitmaps(icon_id,width,image_data);
                INSERT INTO icon_mapping VALUES ('https://one.test/path',1);
            """)
            db.execute("INSERT INTO favicon_bitmaps VALUES (1,32,?)", (png,))
        db.close()
        data = read_profile(self.profile)
        self.assertEqual(data["name"], "Júlia")
        self.assertEqual([x["url"] for x in data["links"]], [links[0]["url"], links[3]["url"]])
        self.assertEqual(data["links"][0]["icon"], base64.b64encode(png).decode())
        self.assertFalse(data["links"][1]["icon"])

    def test_refresh_and_isolation(self):
        destination = self.root.parent / "Koi"
        self.save("苗 </script><script>alert(1)</script>", [{"url": "https://first.test/"}])
        path = install(read_profile(self.profile), destination)
        original = path.read_text(encoding="utf-8")
        self.assertIn("苗", original)
        self.assertNotIn("</script><script>alert", original)
        self.assertNotIn("DO-NOT-COPY", original)
        self.save("Renamed", [])
        install(read_profile(self.profile), destination)
        refreshed = path.read_text(encoding="utf-8")
        self.assertIn("Renamed", refreshed)
        self.assertNotIn("first.test", refreshed)
        (self.profile / "Preferences").write_text("{")
        with self.assertRaises(ValueError):
            install(read_profile(self.profile), destination)
        self.assertEqual(path.read_text(encoding="utf-8"), refreshed)

    def test_live_refresh(self):
        import os
        import time
        dest = self.root.parent / "Koi"
        sync = ProfileSync(dest)
        sync.refresh(self.profile)
        self.save("New name", [{"url": "https://added.test/"}])
        updated = time.time_ns() + 5_000_000_000
        os.utime(self.profile / "Preferences", ns=(updated, updated))
        sync.refresh(self.profile)
        html = (dest / "index.html").read_text(encoding="utf-8")
        self.assertIn("New name", html)
        self.assertIn("https://added.test/", html)


if __name__ == "__main__":
    unittest.main()
