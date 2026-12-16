# PawTalky Care

Pet health records and reminders in Sinhala and English. This is Phase 1 (MVP) of the business plan.

## Run it on a phone

1. Install **Expo Go** from the Play Store or App Store.
2. Run `npm start` here, with the phone on the same Wi-Fi.
3. Scan the QR code.

`npm run web` opens a browser preview. It saves data but cannot send notifications.

## Checks

    npm test            # reminder and date logic
    npm run typecheck
    npx expo-doctor

## Build an installable Android app

Needs a free Expo account. Nothing is uploaded until you run these.

    npx eas-cli@latest login
    npx eas-cli@latest build --platform android --profile preview

Before the first Play Store release, confirm `android.package` in `app.json` (`lk.pawtalky.care`).
It cannot be changed afterwards.

## Where things are

- `src/app/` screens (each file is a route)
- `src/lib/schedule.ts` reminder rules: next due dates and when to notify
- `src/lib/db.ts` SQLite tables and queries
- `src/lib/notifications.ts` local notifications, rebuilt from the database after every change
- `src/lib/strings.ts` all English and Sinhala text

Data is stored only on the phone. There is no account, server or backup yet.
