# ReelFreeze

A local-only Chrome extension (Manifest V3) that tracks Instagram Reels, drains feed color into grayscale, triggers check-in roasts every 10 Reels, freezes Reels at your daily limit, resets automatically at 12:00 AM, and celebrates streaks with an animated miniature.

## Features
- **Master ON / OFF Switch:** Pause or resume counting, overlays, pill, and grayscale right from the popup (badge switches to `OFF`).
- **Automatic Daily Reset (12:00 AM):** Clears today's count, bonus Reels, seen-Reel cache, and optional **Today only** limit overrides every midnight local time via `chrome.alarms` plus focus/visibility backups.
- **Roasts Every 10 Reels Only:** Stays quiet between milestones; check-in roasts fire on Reels 10, 20, 30, and so on (with calm status text on Freeze otherwise).
- **4 Animated Avatars & Streak Outfits:** Girl, Boy, Cat, and Sleepy Student with Day 3 sunglasses, Day 5 crown, and Day 7 disco halo + dance (`count <= limit` counts as a win).
- **Progressive Grayscale:** Washes out Instagram Reels as you approach your limit.
- **Freeze Lock & Rescue Options:** Pauses videos at limit (restoring audio state on unlock), keeps `/direct/inbox/` accessible, and includes a typing-based emergency +3 Reels unlock.
- **Night-Owl Curfew & Study Focus:** Halves the limit late at night (23:30-04:59) or locks Reels to zero during study blocks.
- **7-Day Habit Chart, Custom Roast Packs & PNG Share Cards:** Import/export JSON roasts and download Flex/Shame cards.

## How to Install (Desktop Chrome / Edge / Brave)
1. Click the green **Code** button above and choose **Download ZIP**.
2. Extract the ZIP folder on your computer.
3. Open `chrome://extensions` (or `edge://extensions` / `brave://extensions`) and enable **Developer mode**.
4. Click **Load unpacked** and select the extracted folder.
5. Open `https://www.instagram.com/reels/` and refresh.

## Privacy
All counts, settings, history, and custom roasts stay strictly in `chrome.storage.local` on your device with no external servers or tracking.

## Collaborators
- Seelam Venkata Chaitra (`svchaitra2006-sudo`)
- V. Dileep Kumar Reddy (`yoursdilip06`)

## Contributors
- Seelam Venkata Chaitra (@svchaitra2006-sudo)
- V. Dileep Kumar Reddy (@yoursdilip06)


## Contributors
- Seelam Venkata Chaitra (@svchaitra2006-sudo)
- V. Dileep Kumar Reddy (@yoursdilip06)
