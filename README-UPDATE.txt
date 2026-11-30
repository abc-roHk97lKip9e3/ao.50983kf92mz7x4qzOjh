winOS – Personalization & Apple Design Update

Upload all files from this folder to the ROOT of your existing GitHub Pages repository and replace the old files.

What's new:
- Uses the exact logo image supplied by the user, recolored white on black for app icons and the lock screen.
- Three selectable app appearances: Classic, Glassmorphism, Apple Design.
- Extensive appearance settings (colors, spacing, typography, corners, block cards, navigation, background image position/blur/fade, etc.).
- Login/lock screen customization: colors, serif typography, title, setup/unlock descriptions, field labels, button labels and footer.
- Optional functions in Settings: seconds clock/date, haptic feedback, focus mode and custom daily motto.
- Date and live clock with seconds at the bottom of the app (enabled by default).

Important:
- Keep an encrypted backup before replacing app files.
- Do not clear Safari website data during the update. The encrypted vault is stored in this browser's local storage.
- After GitHub Pages finishes deploying, fully close and reopen the installed PWA. If the old shell remains, open the site once in Safari and reload it; the updated service worker uses a new cache version.
- App design and login personalization are saved locally. Login appearance preferences are intentionally stored separately in local browser storage because they must be available before entering the PIN; they contain cosmetic settings only, never the PIN or encrypted personal content.
