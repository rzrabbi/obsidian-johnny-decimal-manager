# Changelog

## 1.1.0

### Important fix

In 1.0.x, renaming an area folder with Clean View on could change its number on disk. For example, `10-19 Finance` could become `10 Finance`. This happened when the "Area naming style" setting showed the number differently from the real folder name.

**If you renamed an area with an earlier version, please check that its number is still how you want it.**

### New

- **Root folder setting.** Keep your areas inside any folder, such as `Work/`, instead of the vault root. Leave it empty to keep using the vault root.
- **Press Enter to create.** The cursor starts in the right field.
- **New notes open** as soon as you create them.

### Changed

- "Create jd item inside" now appears only on your root folder, areas, and categories.
- "File" is turned off when the number is an area or a category, because those are always folders.

### Fixed

- Clean View could show an old name, or show the number again, after a rename.
- "Create jd item inside" could create the item somewhere else than the folder you clicked.
- "Replace native New folder button" now works in every language, not only English.
- Pressing Enter to confirm Japanese or Chinese input no longer creates the item too early.

## 1.0.1 (2026-05-16)

- Improved stability and compatibility based on automated review feedback.
- Refined a few interface labels and behaviors.
- Added release tooling so updates are easier to verify and publish.

## 1.0.0 (2026-05-05)

First public release.

- Create Johnny.Decimal areas, categories, and items from Obsidian.
- Create missing parent folders.
- Suggest the next free number and prevent duplicates.
- Hide number prefixes in the file explorer without renaming files.
- Show areas as a range or a single number.
