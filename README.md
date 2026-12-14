# Questing

A React + TypeScript quest log for Windows and Android. Tasks are grouped into:

- **Main Quests** - longer-term things you're working on
- **Side Quests** - things to get done ASAP
- **Contracts** - optional things you could do
- **Treasure Hunt** - your wishlist

The interface is intentionally black and white for this first pass. Add a quest, set an optional due date and location, group quests by type or location, reorder quests within their group, add notes, search, edit, complete, or delete them.

## Run locally

Install Node.js 22.12 or later, then from this folder:

```powershell
npm install
npm run dev
```

Without Supabase credentials the app opens in **Local preview** mode. Example quests are stored in this browser only and do not sync between devices.

## Enable account sync

1. Create a Supabase project on its free plan.
2. In the Supabase SQL editor, run [`supabase/migrations/20261208000000_create_quests.sql`](./supabase/migrations/20261208000000_create_quests.sql).
3. If the quests table already exists, also run [`supabase/migrations/20261208010000_add_quest_location_and_order.sql`](./supabase/migrations/20261208010000_add_quest_location_and_order.sql).
4. Copy `.env.example` to `.env.local` and fill in the project URL and publishable/anon key from the Supabase project settings.
5. Restart the dev server. Create an account in Questing, then sign in on your other devices.

Row-level security restricts quest access to the signed-in owner. Do not put a Supabase service-role key in the browser app.

## Install on Windows

Run `npm run build`, deploy the `dist` folder to an HTTPS host, and open the site in Chrome or Edge. Use the browser's **Install app** action to add it to Windows.

## Package for Android

Install Android Studio and its Android SDK, then run:

```powershell
npx cap add android
npm run android:sync
npm run android:open
```

Build or run the Android app from Android Studio. The Android package uses the same React app as the PWA.
