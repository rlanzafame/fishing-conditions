# Preferences: plan

Status: approved, steps 1 to 4 released as 1.4.0 (19 December 2026). Source: `feedback.md`, "Round 2" (git history, commit 77f979f) and step 3 of ROUND3.md.

## Idea

Your limits decide what counts as Good, OK and Poor. Every answer in the app comes from one function (`evalDay` in `src/ui/kit.js`), so a changed limit updates Home, Best Where, Best When, Best What, Highlights and the day pages at once. They stay on the phone.

## What can be changed

| Activity | Limits now | Can be ignored |
|---|---|---|
| Crab | waves 3 / 5 ft (before breaking), wind 8 / 12 kt, 1½ h before and after high tide | waves, wind, dark |
| Clams | water below 0.0 ft, wind 15 / 25 kt | wind |
| Mussels | water below +0.5 ft, surf 4 / 6 ft (breaking), wind 15 / 25 kt | surf, wind |
| Boat | wind 10 / 15 kt, gusts 15 / 20 kt, chop 1 / 2 ft, seas 4 / 6 ft, visibility 3 / 1 nm | nothing (see Safety) |

The two numbers are "good up to" and "OK up to". The boat limits and the low tide limit can already be changed, on two other pages. They move here, and what people saved is kept.

## The page

1. **Profiles** at the top, as buttons, for all shore activities:
   - Limits, pick one: App limits · Careful (wave and wind limits about a third lower) · Less careful (about a third higher).
   - Ignore, any number: Don't mind the surf · Don't mind the dark (crab only; clams keep their legal hours) · Don't mind the wind.
2. **One folding part per activity**, the one of your trip open. Each limit is a bar from green to orange to brown with two handles. Below it: "App: 3 and 5 ft" when changed.
3. **Switch "Ignore"** beside each limit.
4. **Changed values are marked** with a dot and a colored edge, with "Undo" for one value and "Reset all" at the bottom.
5. **"Share my limits"** opens a filled-in GitHub issue. It is public and needs a GitHub account, and says so first.

## In the rest of the app

- A gear on Best Where, Best When, Best What, the day page and the data sheet. It opens the part for that activity. Going back shows the page as it was, with new answers.
- An answer made with your own limits says "Your limits". An ignored factor stays in the list, gray, with its value: "Waves: 6 ft, ignored".

## Safety

- Decided: ignoring something also covers the official warnings about it. They stay visible but do not count (surf ignored: a High Surf Advisory is shown, and the day can still be usable). All other warnings count as before.
- Closures and seasons always count.
- Missing or old data is never Good, unless that factor is ignored.
- Ignoring the surf never makes a day plain "Good": it says "Good, surf ignored".
- Boat limits can be moved but not ignored, and the Tomales mouth stays "with care" at best.

## Steps

1. Limits and switches in the calculation, with tests. Move the two existing settings.
2. The page: bars, switches, marks, undo and reset.
3. Gear, "Your limits" and ignored factors in the answers.
4. Profiles and sharing.
5. Later: the wizard (a few questions that set the same values), and your own ranking rules.

Steps 1 to 4 as one preview for review, then 1.4.0.

## Answers (19 December 2026)

1. With something ignored, a day may be "Good, surf ignored" and rank first. The label always says what was left out.
2. A profile changes all shore activities. It never changes the boat.
3. Profiles: Don't mind the surf, Don't mind the dark, Don't mind the wind, Careful, and Less careful (raises the limits; added by the user).
4. The wizard comes later.

After the first preview: "Default" instead of "App limits", "Ignore surf, wind, darkness" instead of "Don't mind the …". The three levels are round "pick one" choices with their numbers, apart from the Ignore checkboxes. Order: shore trips (folds), boat, then the species.
