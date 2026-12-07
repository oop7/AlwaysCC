# Changelog

## 1.1
- Rewrote caption selection to use the YouTube player API instead of clicking menus (no more menu popping up over the video, no dependence on English UI text).
- Multi-language support: ordered language list; uses the video's spoken language if it's in the list, otherwise the first entry.
- Option to prefer manual captions over auto-generated; auto-translate is now an optional fallback.
- Replaced the document-wide MutationObserver and fixed timeouts with `yt-navigate-finish` and tracklist polling.
- Popup redesigned: language codes, manual-first checkbox, translate-to field.
- Manifest: removed URL pattern from `permissions`; bumped version to 1.1.
- Replaced `package.ps1` with cross-platform `package.py`; added `build/` to `.gitignore`.
- Added console logging (`AlwaysCC:` prefix) for debugging.
