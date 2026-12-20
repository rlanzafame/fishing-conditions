# Inbox

Every point from our chats, numbered, so nothing is lost. Managed by `/go` (see `~/.claude/skills/go/SKILL.md`).
Letters: F feedback · I idea · T task · Q question for you. The section an item is in is its status.

Tags: `general` `tides` `boat` `surf` `design` `rules`
Last capture: 2026-12-20T14:57:30Z
Next number: 82

## Needs you

- **Q3** [tides] Mussel tide limit? Placeholder +0.5 ft. *(12-18)*
- **Q4** [tides] Which mussel places? Muir Beach is only an example. *(12-18)*
- **Q5** [tides] Do your limits (0.0 ft for clams) come from tide tables or from real water levels? The app now compares them with the likely real level. *(12-18)*
- **Q6** [tides] How much later is low tide inside Bodega Harbor than at the entrance? *(12-18)*
- **Q7** [boat] Are the skiff limits right? Gusts, seas, steepness, visibility and the Tomales mouth are Claude's judgement. *(12-18)*
- **Q8** [surf] Are the surf limits for shore trips right? *(12-18)*

## Claude can do

- **T14** [surf] Check how good the beach model is 3 to 7 days ahead. A daily job keeps the forecasts since 1.5.0; run `scripts/wave-log.mjs check` in mid-January. *(12-18)*
- **T68** [rules] Check the crab trap rule again after the mid-January 2027 review (Fishing Zone 3). *(12-19)*

## Doing

## Parked

- **I75** [general] Content manager role, desktop only: a review page that runs on the user's computer and shows what the app says about one what, where or when, with sources and dates. The user accepts, corrects or comments; Claude updates the data files, runs the checks and releases. *(12-20)*
- **I76** [general] Show per place how well it is known: on paper, researched, visited. *(12-20)*
- **I77** [rules] Visit checklist per place: posted hours, parking, access, hazards. Includes Q70: are the night closures right ("Not allowed" at Stinson, Muir, China Beach and Fort Funston, only a warning at state and county beaches)? *(12-20)*
- **I78** [general] Bring corrections from GitHub issues into the review page (I75). Issues are public: corrections to the app only, no trip notes. *(12-20)*
- **I79** [general] Connect to the separate, private fishing notes project, once it exists. Notes never go in this repo or the app; only general rules that the user picks, such as when a species is worth trying. To decide: how such a rule is handed over, and how the app names its basis. *(12-20)*
- **I65** [general] Preferences wizard: a few simple questions that set the limits, after the sliders have been used for a while. *(12-19)*
- **I56** [tides] Average tidal cycle in tide charts: a typical day's rise and fall at that place, to compare a day with. This was the idea behind F52; the flat average line was a misreading. *(12-19)*
- **I54** [tides] Moonrise and moonset in the sun and moon pop-up (needs a moon position calculation). *(12-19)*
- **I38** [general] Per place: parking cost and ease by time of day, carrying distance. *(12-19)*
- **I39** [general] Ranking rules that users can change, on the preferences page. *(12-19)*
- **T11** [general] Scheduled job for buoys and health notices (not readable from a browser). *(12-18)*
- **I15** [surf] Rip current and wave run-up forecasts from the NWS near-shore model; needs a scheduled job. *(12-18)*
- **I12** [general] Suggest the best activity; how each beach faces the surf. *(12-18)*

## Done

- **F81** [general] Help page starts with what the app is for, an example and how to give feedback. Released as 1.6.0. *(12-20)*
- **F80** [design] Share button on the Help page: the phone's own share menu, or copy the link. Released as 1.6.0. *(12-20)*
- **F72** [rules] Rules page: an arrow per species in the season overview goes to its rules; species start closed; "Checked by Claude". *(12-19)*
- **F73** [design] "Details" instead of "Full day" in Best When, Best What and Best Where. *(12-19)*
- **Q74** [general] Patch releases need no check with the user first. *(12-19)*
- **Q69** [rules] The Rules page is clear, grouped by where each rule applies. *(12-19)*
- **T71** [general] Release 1.5.0 and delete the branches `high-tides` and `preferences`. *(12-19)*
- **F66** [rules] Rules take the location into account (the January 2 trap date is for fishing zones 1 to 5), all rules checked again, a few more added, shown by area on the Rules page. *(12-19)*
- **T67** [general] Everything Claude could do alone: rules check, bag limits, wave forecast log, loading. *(12-19)*
- **T9** [rules] Bag limits confirmed: mussels 10 pounds in the shell, gaper clams 10. *(12-19)*
- **T30** [general] Loading: tide predictions come with the app, and a hanging source cannot hold a page for more than 25 s. No scheduled job needed. *(12-19)*
- **F64** [design] Preferences page: carefulness as round "pick one" choices with their numbers, apart from the Ignore checkboxes; "Ignore" instead of "Don't mind"; shore part folds; boat moved up. *(12-19)*
- **F37** [general] Preferences: sliders for limits, ignore switches, profiles, reset, share through a filled-in issue. Ignored things: official warnings stay visible but do not count, and the label says "Good, surf ignored". Released as 1.4.0; see PREFERENCES.md. *(12-19)*
- **T63** [general] Release 1.3.0. *(12-19)*
- **F61** [design] The button back to Best Where looks like the app's other buttons. *(12-19)*
- **F62** [design] Kraken: wider splash, more varied glass pieces, light brown liquid from bottle to mouth. *(12-19)*
- **F33** [tides] Tapping the tide in an answer goes to Tides, with a clear button back to the same view. *(12-19)*
- **Q60** [tides] Decided: a warning on the better high tide makes the whole day count as dangerous, also when the other tide is clear. *(12-19)*
- **F31** [design] Switch between the high tides of a day, in Best Where, Best When and on the day page. *(12-19)*
- **F57** [design] Kraken tricks: poke pole catches a monkeyface eel, bottle gets drunk and smashed, struggling face when pulled far; pole with wire, line and hook. *(12-19)*
- **F58** [design] Thinner 0 ft line on the home page. *(12-19)*
- **T59** [general] Fewer approval prompts: rules for editing project files and reading GitHub runs, simpler commands. `feedback.md` is left alone until the user says to process it. *(12-19)*
- **F35** [design] Kraken instead of "Evaluate": small, tentacles around the three icons, poke pole and bottle. Text "Drag item to kraken to evaluate options." *(12-19)*
- **F36** [design] Favicon and iPhone home screen icon from the Kraken. *(12-19)*
- **F55** [tides] Home tide picture: a solid white 0 ft line instead of the average; the Tides pages keep the average for now. *(12-19)*
- **F34** [design] Pop-up with sun and moon times, from every sunrise, sunset and moon. *(12-19)*
- **F50** [design] Round sun and moon icons, moon-colored moon. *(12-19)*
- **F51** [design] Home tide picture without the date. *(12-19)*
- **F52** [tides] Year's average tide as a dashed line in tide charts. *(12-19)*
- **F53** [general] 24-hour time everywhere. *(12-19)*
- **F32** [design] Best Where, open item: sunrise, sunset and moon phase as icons. *(12-19)*
- **F46** [design] Home circle a little higher, with Where and When level with Evaluate. *(12-19)*
- **F47** [design] Home: the best day as a picture with tide, sun and moon. *(12-19)*
- **F48** [design] Best Where: day, time and tide on one line, in 24-hour time with icons. *(12-19)*
- **T49** [general] Versions, changelog and automatic releases, starting at 1.0.0. *(12-19)*
- **T29** [general] Issue forms that set the labels by themselves; works only after a merge to main. *(12-19)*
- **T25** [general] The five `user-` labels. *(12-19)*
- **Q26** [design] Ranking: good, OK, poor; inside each, nearest first from you or the Golden Gate. *(12-19)*
- **Q27** [general] Crab places are fine for now; corrections come through issues. *(12-19)*
- **Q28** [tides] One light hour is enough to count as daylight. *(12-19)*
- **F40** [design] Best Where: day in front of the time, lines between week and day, button to the end of the list. *(12-19)*
- **F41** [design] Baker Beach as default. *(12-19)*
- **F42** [design] Home circle within reach of the thumb; key information, preferences and help above it. *(12-19)*
- **F43** [tides] Tide charts easier to slide with a thumb. *(12-19)*
- **T44** [general] Live site: the app is the front page. *(12-19)*
- **F45** [general] feedback.md is cleared once it is processed. *(12-19)*
- **F17** [general] Round 2 from feedback.md: home page with What, Where, When (select and evaluate), five tabs, shared warnings. See ROUND2.md. *(12-18)*
- **F18** [surf] Crab from shore: compare all places by date. Waves under 3 ft good, 3–5 OK, over 5 no. *(12-18)*
- **F19** [surf] Those wave limits are heights before breaking; explain this in the details and the documentation. *(12-18)*
- **F20** [surf] Crab wind: 12–15 kn poor, over 15 not worth it; surf lowers the wind grade. *(12-18)*
- **F21** [design] Make the length of the forecast obvious; a good tide day can still be good when the forecast is not known yet. *(12-18)*
- **F22** [tides] Crab: daylight first, show trips in the dark. *(12-18)*
- **I23** [general] Crab places from Sonoma to Half Moon Bay, marked "not checked by you". *(12-18)*
- **T24** [general] Work through the night without asking. *(12-18)*
- **Q2** [design] Home screen: replaced by the What, Where, When circle. *(12-18)*
- **Q13** [surf] Beyond the official surf forecast the app says "Good so far", labelled as an early forecast. *(12-18)*
- **T1** [general] GitHub Pages turned on: `gh-pages`, `/ (root)`. *(12-18)*
- **F16** [surf] Add surf forecasts, show them with the NOAA marine forecast, and use both for insight. *(12-18)*
- **T10** [surf] Compare estimated and official surf on more days: done, see RESEARCH.md. *(12-18)*
