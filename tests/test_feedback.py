import json
import os
import tempfile
import time
import unittest
from pathlib import Path

from koi import MAX_LINKS, SEARCH_FALLBACK, ProfileSync, install, read_profile


class FeedbackTest(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name) / "User Data"
        self.profile = self.root / "Default"
        self.profile.mkdir(parents=True)
        (self.root / "Local State").write_text(json.dumps({"profile": {
            "last_used": "Default", "info_cache": {"Default": {"name": "Home"}}}}))
        self.destination = Path(tmp.name) / "Koi"
        self.prefs = {"profile": {"name": "Ana"}, "custom_links": {"list": []}}
        self.write_prefs()

    def write_prefs(self):
        (self.profile / "Preferences").write_text(json.dumps(self.prefs), encoding="utf-8")

    def write_bookmarks(self, children):
        (self.profile / "Bookmarks").write_text(json.dumps({"roots": {
            "bookmark_bar": {"type": "folder", "children": children},
            "other": {"type": "folder", "children": [
                {"type": "url", "name": "Other", "url": "https://other.test/"}]}}}),
            encoding="utf-8")

    def test_default_provider_from_preferences(self):
        self.prefs["default_search_provider_data"] = {"mirrored_template_url_data": {
            "short_name": "Google", "url": "https://www.google.com/search?q={searchTerms}"}}
        self.write_prefs()
        self.assertEqual(read_profile(self.profile)["search"], {
            "name": "Google", "template": "https://www.google.com/search?q={searchTerms}"})

    def test_provider_falls_back_to_secure_preferences(self):
        self.prefs["default_search_provider_data"] = {"mirrored_template_url_data": {}}
        self.write_prefs()
        (self.profile / "Secure Preferences").write_text(json.dumps({
            "default_search_provider_data": {"template_url_data": {
                "short_name": "DuckDuckGo", "url": "https://duckduckgo.com/?q={searchTerms}"}}}))
        self.assertEqual(read_profile(self.profile)["search"]["name"], "DuckDuckGo")

    def test_unsafe_providers_fall_back_to_brave(self):
        for url in ("http://www.google.com/search?q={searchTerms}",
                    "javascript:{searchTerms}",
                    "https://user:pw@search.test/?q={searchTerms}",
                    "https://search.test/?q=koi"):
            self.prefs["default_search_provider_data"] = {"mirrored_template_url_data": {
                "short_name": "Bad", "url": url}}
            self.write_prefs()
            self.assertEqual(read_profile(self.profile)["search"], SEARCH_FALLBACK, url)

    def test_bookmarks_follow_custom_shortcuts(self):
        self.prefs["custom_links"]["list"] = [{"title": "Mine", "url": "https://mine.test/"}]
        self.write_prefs()
        self.write_bookmarks([
            {"type": "url", "name": "Bar one", "url": "https://mine.test/"},
            {"type": "url", "name": "Docs", "url": "https://docs.test/x"},
            {"type": "folder", "name": "Folder", "children": [
                {"type": "url", "name": "Inside", "url": "https://inside.test/"}]},
            {"type": "url", "name": "Bad", "url": "javascript:alert(1)"},
        ])
        data = read_profile(self.profile)
        self.assertEqual([x["title"] for x in data["links"]], ["Mine", "Docs", "Inside"])
        self.assertEqual([x["url"] for x in data["links"]],
                         ["https://mine.test/", "https://docs.test/x", "https://inside.test/"])

    def test_link_limit(self):
        self.write_bookmarks([{"type": "url", "name": f"Site {i}", "url": f"https://s{i}.test/"}
                              for i in range(20)])
        self.assertEqual(len(read_profile(self.profile)["links"]), MAX_LINKS)

    def test_curated_shortcuts_are_not_hidden_by_cap(self):
        self.prefs["custom_links"]["list"] = [
            {"title": f"Mine {i}", "url": f"https://m{i}.test/"} for i in range(MAX_LINKS + 2)]
        self.write_prefs()
        self.write_bookmarks([{"type": "url", "name": "Bar", "url": "https://bar.test/"}])
        links = read_profile(self.profile)["links"]
        self.assertEqual(len(links), MAX_LINKS + 2)
        self.assertEqual(links[-1]["url"], f"https://m{MAX_LINKS + 1}.test/")

    def test_bad_bookmarks_file_is_ignored(self):
        (self.profile / "Bookmarks").write_text("{")
        self.assertEqual(read_profile(self.profile)["links"], [])

    def test_install_injects_provider_without_breaking_page(self):
        self.prefs["default_search_provider_data"] = {"mirrored_template_url_data": {
            "short_name": "Google", "url": "https://www.google.com/search?q={searchTerms}"}}
        self.write_prefs()
        page = install(read_profile(self.profile), self.destination).read_text(encoding="utf-8")
        self.assertIn('"name": "Google"', page)
        self.assertIn("form-action https:", page)
        self.assertIn('id="settings"', page)

    def test_sync_picks_up_bookmark_edits(self):
        sync = ProfileSync(self.destination)
        self.assertTrue(sync.refresh(self.profile))
        self.assertFalse(sync.refresh(self.profile))
        self.write_bookmarks([{"type": "url", "name": "Fresh", "url": "https://fresh.test/"}])
        stamp = time.time_ns() + 5_000_000_000
        os.utime(self.profile / "Bookmarks", ns=(stamp, stamp))
        self.assertTrue(sync.refresh(self.profile))
        html = (self.destination / "index.html").read_text(encoding="utf-8")
        self.assertIn("Fresh", html)
        self.assertIn("https://fresh.test/", html)

    def test_sync_picks_up_secure_search_change(self):
        sync = ProfileSync(self.destination)
        sync.refresh(self.profile)
        (self.profile / "Secure Preferences").write_text(json.dumps({
            "default_search_provider_data": {"template_url_data": {
                "short_name": "Ecosia", "url": "https://www.ecosia.org/search?q={searchTerms}"}}}))
        self.assertTrue(sync.refresh(self.profile))
        self.assertIn("Ecosia", (self.destination / "index.html").read_text(encoding="utf-8"))


if __name__ == "__main__":
    unittest.main()
