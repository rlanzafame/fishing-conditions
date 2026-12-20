# Changelog

What changed in each release, newest first. Format: [Keep a Changelog](https://keepachangelog.com/en/1.1.0/). Versions: [semantic versioning](https://semver.org/), where for this app

- **major** (2.0.0): saved settings or shared links stop working, or the app works in a clearly different way
- **minor** (1.1.0): something new
- **patch** (1.0.1): fixes, and updates to rules, places or limits

## [Unreleased]

## [1.6.1] - 2026-12-20

### Changed

- The Help page explains better how to use the Kraken, and that the other pages start from your choices on the home page.
- The Kraken in the app icon holds its poke pole and its bottle.

## [1.6.0] - 2026-12-20

### Added

- A share button on the Help page. On a phone it opens the phone's own share menu; on a computer it copies the link to the app.
- The Help page starts with what the app is for, an example, and how to give feedback.

## [1.5.1] - 2026-12-19

### Changed

- Rules page: the rules of each species start closed. The arrow beside a species in the season overview opens its rules and goes there.
- The Rules page says who checked the rules: Claude.
- The button "Full day" in Best Where, Best When and Best What is now called "Details".

## [1.5.0] - 2026-12-19

### Added

- Every rule says where it applies: all of California, fishing zones, a county or one place. The Rules page is grouped that way, and each day page shows only the rules for that place and day.
- Posted hours. Muir, Stinson and China Beach and Fort Funston are closed to everyone at night, so a night trip there is "Not allowed". At places where perhaps only the parking closes, the app warns.
- Confirmed limits: 10 pounds of mussels in the shell, 10 horseneck clams. Also rock crab, gear rules, protected areas near each place and health warnings by county.
- Places you add: a warning inside a protected area, in San Francisco Bay for crab, and outside the coast that the rules were checked for.

### Changed

- The crab trap date names its fishing zones, and says that the mid-January review can change it.
- Sharp Park Beach warns about the collapsed end of Pacifica Pier and closed streets.
- Tide predictions come with the app, to the end of 2028, so tides load at once. A source that does not answer can no longer hold a page for more than 25 seconds.

### Fixed

- Drakes Beach is inside the Point Reyes reserve, not on its edge.

## [1.4.0] - 2026-12-19

### Added

- Preferences: your own limits for tide, waves, surf, wind and the boat, with sliders. Every answer in the app uses them at once, and they stay on the phone. Changed values are marked, with the app's value beside them.
- Ignore the surf, the wind or the dark, for one activity or all shore trips. The answer says so ("Good, surf ignored"). What is ignored, and official warnings about it, stay visible but do not count. Other warnings, closures and seasons always count.
- Ready-made limits: Careful and Less careful.
- Share my limits: opens a filled-in, public GitHub issue.
- A button to the limits on every page that uses them.

### Changed

- The boat limits moved from the boat page to Preferences. Limits that were saved before are kept.

### Fixed

- Trips in the dark showed a piece of code instead of the moon icon.

## [1.3.0] - 2026-12-19

### Added

- Days with two usable high tides have a switch between them, in Best Where, Best When and on the day page. Each tide has its own answer, hours, reasons and warnings.
- Tap the tide in an answer to see it in the tide chart, with your hours marked, and a button back.

### Changed

- Going back shows a page as you left it: the same scroll position, and in Best Where and Best When the same view, day, open places and chosen tides.

## [1.2.1] - 2026-12-19

### Fixed

- Tapping the Kraken's bottle could freeze the Kraken.

## [1.2.0] - 2026-12-19

### Added

- A Kraken on the home page instead of the "Evaluate" circle. It holds What, Where and When, a poke pole and a bottle; drag an item to it to evaluate options. It keeps still if your phone is set to reduce motion.
- Tap the Kraken's poke pole or its bottle to see what happens. Pull an item far away and it struggles to hold on.
- An app icon, also used when you save the app to a phone's home screen.

### Changed

- The tide picture on the home page shows the 0 ft line (solid white) instead of the year's average. The Tides pages keep the average.

## [1.1.0] - 2026-12-19

### Added

- Sun and moon pop-up: tap a sunrise, sunset or moon anywhere for twilight times, hours of daylight, the shape of the moon and the next phases.
- Tide charts show the year's average level at that place as a dashed line.

### Changed

- 24-hour time everywhere.
- New round sun and moon icons. The moon is drawn as it looks that day.
- The tide picture on the home page no longer repeats the date.

## [1.0.0] - 2026-12-19

First public release, with live data.

### Added

- Home page with What, Where and When: tap to choose, or drag one to the center to find its best options.
- The best day as a picture on the home page: tide, usable hours, sunrise, sunset and moon.
- Best Where: 18 places for crab from shore, Salmon Creek to Half Moon Bay, compared as a list, by day and on a map. Good places first, then nearest.
- Best When: suitable days by day, week, month or list, showing where the official forecast, the early forecast and the weather forecast end.
- Trips for Dungeness crab from shore, horseneck clams, mussels and a 15 ft skiff, each with a data sheet of limits, rules and sources.
- Day pages with tide, measured water level, surf, offshore waves, wind, light and current.
- Highlights, Tides, Sea and Rules tabs, a low tide finder and an hour-by-hour boat check.
- Official warnings that open and link to their source.
- Your location and your own places, kept only on your phone.
- "Suggest a change" links that open a filled-in form on GitHub.

### Known limits

- Places were checked on paper only, not on site.
- Seasons and health rules are checked by hand. The app warns when the last check is more than 7 days old.
- For planning only, not for navigation or safety decisions.

[Unreleased]: https://github.com/rlanzafame/fishing-conditions/compare/v1.6.1...HEAD
[1.6.1]: https://github.com/rlanzafame/fishing-conditions/compare/v1.6.0...v1.6.1
[1.6.0]: https://github.com/rlanzafame/fishing-conditions/compare/v1.5.1...v1.6.0
[1.5.1]: https://github.com/rlanzafame/fishing-conditions/compare/v1.5.0...v1.5.1
[1.5.0]: https://github.com/rlanzafame/fishing-conditions/compare/v1.4.0...v1.5.0
[1.4.0]: https://github.com/rlanzafame/fishing-conditions/compare/v1.3.0...v1.4.0
[1.3.0]: https://github.com/rlanzafame/fishing-conditions/compare/v1.2.1...v1.3.0
[1.2.1]: https://github.com/rlanzafame/fishing-conditions/compare/v1.2.0...v1.2.1
[1.2.0]: https://github.com/rlanzafame/fishing-conditions/compare/v1.1.0...v1.2.0
[1.1.0]: https://github.com/rlanzafame/fishing-conditions/compare/v1.0.0...v1.1.0
[1.0.0]: https://github.com/rlanzafame/fishing-conditions/releases/tag/v1.0.0
