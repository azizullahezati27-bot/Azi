# AZi social sign-in provider setup

The AZi entry screen now includes Facebook, X/Twitter, and Apple sign-in buttons. The frontend uses Supabase Auth OAuth providers and returns to:

`https://azizullahezati27-bot.github.io/Azi/`

To activate each provider, credentials owned by the AZi project owner are required.

In Supabase Dashboard → Authentication → Sign In / Providers:

1. Enable Facebook and enter the Facebook App ID and App Secret from the AZi Facebook developer application.
2. Enable X (Twitter) and enter the OAuth client credentials from the AZi X developer application.
3. Enable Apple and enter the Apple Services ID, Team ID, Key ID, and private key.

For each provider, add this Supabase callback URL to its developer-console redirect/callback allowlist:

`https://vwapnekvffclveogeqkm.supabase.co/auth/v1/callback`

In Supabase Dashboard → Authentication → URL Configuration, add this site URL to the allowed redirect URLs:

`https://azizullahezati27-bot.github.io/Azi/`

Do not place provider secrets in the website source or GitHub repository. Email/password sign-up remains available independently of the social providers.
