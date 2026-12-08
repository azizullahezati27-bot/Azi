# AZi — Social Network

A mobile-friendly first prototype for the independent AZi social app.

## Included in this prototype
- Responsive home feed and post composer
- Text posts and image preview/upload (up to 3 MB)
- Likes, comments, save posts, search, share
- Light/dark appearance
- Local browser persistence using localStorage

## Run
Open `index.html` in a modern browser, or enable GitHub Pages for this repository and select the `main` branch with `/(root)` as the publishing source.

## Important status
This is a front-end prototype. Posts are stored only in the current browser. Real accounts, phone/email verification, cross-device synchronization, server-side media storage, notifications, messaging, and voice/video calls are not connected yet. Do not use this prototype to store sensitive information.

## Next implementation stage
Connect a dedicated backend (authentication, database, storage, access policies) before enabling real multi-user features.


## Supabase backend (setup in progress)

The initial database schema is in `supabase/schema.sql`. It creates profiles, posts, comments, and likes with Row Level Security (RLS) policies.

### Connect a dedicated AZi Supabase project

1. Create a **separate Supabase project for AZi** (do not reuse a database belonging to another app).
2. Open the project's SQL Editor and run the complete contents of `supabase/schema.sql`.
3. Copy the Project URL and the **publishable** API key from the project API settings.
4. The frontend integration will use those two public values. Never put a `service_role` or secret key in browser code or GitHub.
5. Enable the email authentication provider and configure the site's allowed redirect URLs before testing sign-up and sign-in.

The database schema is prepared, but the live database has **not** been changed and the website is **not yet connected**. The Supabase project currently visible in the connected account has a generic project name and may belong to another app, so it has intentionally not been modified.
