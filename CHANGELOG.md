# Changelog

All notable user-facing changes to **MIB to the Future** are documented in this file.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added
- **Refreshed Design System & Visual Hierarchy**: Updated the entire interface with a cleaner, more modern look, improved light-mode surface contrast, sharper typography (including monospace formatting for OIDs and numeric values), and consistent focus rings, scrollbars, and selection highlights.
- **Improved Notifications**: Toast notifications are now stackable, dismissible, and automatically adapt to your selected Light/Dark theme.
- **Better Accessibility & Keyboard Navigation**: Dialogs, dropdown menus, selects, switches, tabs, and MIB trees now provide full keyboard navigation (`Arrow` keys, `Home`/`End`, `Enter`/`Space`), screen-reader roles/labels, and smoother open/close transitions.
- **Virtualized MIB Tree**: Large MIB trees now render only visible rows using virtual scrolling, keeping scrolling and searching fast and responsive.
- **Instant Query Submission**: Pressing `Enter` in the OID bar now runs the selected SNMP operation immediately.
- **Stricter Input Validation**: SNMP `SET` forms validate IPv4 addresses and OIDs more reliably before sending requests.

### Changed
- **Upgraded Desktop Runtime to Wails v3**: Migrated the application from Wails v2 to Wails v3.2.0, including updated native dialogs, logging, service lifecycle management, Taskfile-based build configuration, `@wailsio/runtime` bindings, and IPv4 dev-server binding for Windows WebView2.
- **Crisper, Lighter Icons**: Replaced the large icon font with lightweight vector icons across the entire workspace, cutting frontend asset size by roughly **3.8 MB** for faster startup and sharper rendering on HiDPI displays.
- **Streamlined Workspace Controls**: Redesigned the top command bar, tab strip, Preferences window, Host Settings, MIB Manager, bookmark modals, log filters, and chart controls for better readability and density.
- **Smoother Drag-and-Drop Reordering**: Replaced manual HTML5 drag-and-drop on workspace tabs and bookmark folders/entries with `@atlaskit/pragmatic-drag-and-drop`, adding crisp drop-edge indicators and more reliable reordering.
- **Smoother Pane Resizing**: Thinner, cleaner split-pane dividers with clear hover feedback.
- **Theme Persistence**: Light/dark mode and accent color preferences now automatically follow system appearance changes until you pick a custom preference.
- **Faster SNMP Walks & Table Loading**: SNMPv2c and SNMPv3 `WALK` and table queries now use `GETBULK` (`BulkWalk`) instead of single-OID `GETNEXT` requests, dramatically reducing round-trips on large tables.
- **Virtualized Log & Table Views**: `LogTab` and `TableTab` now render only visible rows using virtual scrolling, batching large walk/bulk results (capped at 5,000 log entries) to keep the UI smooth under heavy output.
- **Faster Startup**: Charts (`ECharts`), MIB Manager, and SET dialogs are now lazy-loaded on demand, reducing the initial frontend JavaScript bundle by ~53%.
- **Reduced Disk I/O During Polling**: Repeated host usage writes to SQLite are now throttled during frequent polling while immediately persisting configuration changes.

### Fixed
- Fixed missing elevation shadow and inconsistent heading sizes in modals and sidebars.
- Fixed a CSS alignment typo in the MIB Manager status view.
- Fixed theme adaptation for toast notifications and context menus (previously using hardcoded colors).
- Improved local development compatibility with Windows WebView2 dev server hostnames.
- Fixed an issue where opening a table or polling a chart could overwrite a host's saved SNMP write community.
- Fixed stale OID name/syntax resolution after importing or deleting MIB modules by invalidating the OID cache automatically.
- Fixed a polling timer leak when closing a chart tab while an initial SNMP request was still in flight.
- Fixed SNMP `GET`, `GETNEXT`, and `GETBULK` responses ignoring SNMP protocol error flags and added upper-bound port validation (`<= 65535`).
- Fixed SQLite `foreign_keys`, `busy_timeout`, and `WAL` settings to apply consistently across all pooled connections.
- Removed a leftover background demo logger service and unused frontend/backend code and dependencies.

---

## [1.0.2] - 2025-11-03

### Added
- Automatically selects the last used host profile on startup.

### Fixed
- Fixed an issue when reading string values from Windows SNMP agents.
- Fixed OID sorting order in MIB views and tables.

---

## [1.0.1] - 2025-11-02

### Changed
- Updated and standardized the bundled collection of standard MIB modules.

### Fixed
- Fixed MIB file loading and parsing issues.
- Fixed broken documentation links.

---

## [1.0.0] - 2025-11-01

### Added
- Initial public release of **MIB to the Future**.
- Complete SNMPv1, SNMPv2c, and SNMPv3 support (`GET`, `GET-NEXT`, `GET-BULK`, `WALK`, `SET`) with saved multi-device connection profiles.
- Persistent SQLite-backed MIB browser with expandable tree navigation, instant OID search, detailed object metadata, and custom bookmark folders with drag-and-drop.
- Tabbed workspace with sortable SNMP table views, real-time graphing, column operations, searchable request log, and CSV export.
- Light/dark mode with customizable accent color themes and automatic session persistence.
