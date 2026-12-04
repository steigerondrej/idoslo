# iDošlo

**A shared grocery list for the whole household.** One list on everyone's phone, in real time, so what ran out at home actually gets bought.

*„Došlo“ is Czech for “we ran out”.*

👉 **Try it:** [idoslo.vercel.app](https://idoslo.vercel.app) (Czech and English, works on any phone, add it to your home screen)

![iDošlo](https://idoslo.vercel.app/opengraph-image)

## What it does

- **One basket, everyone in it.** Start a basket, invite your family with a link, a code or a QR. Changes show up on every phone instantly.
- **No sign-up.** No e-mail, no password. You pick a name and a character and you are in.
- **Type it the way you say it.** “2 milks, eggs, bread” becomes three items with quantities. Every item gets a category and an emoji on its own from a built-in catalogue (Czech and English).
- **In-store mode.** Big tiles, screen stays on, tick things off as they go into the cart, close the trip when you are done.
- **Works without signal.** The list lives on the phone, changes made in a basement supermarket are sent once you are back online.
- **Favourites and history.** Frequently bought items one tap away, past shopping trips by day.
- **Three looks.** Lavender (cute characters), Calm (black and white) and Superhero (comic style). Light and dark mode. And in winter it snows ❄️

## Under the hood

| Layer | Tech |
|---|---|
| App | Next.js 16, React 19, Tailwind CSS 4, installable PWA |
| Data and sync | Supabase: Postgres, Realtime, anonymous auth, row-level security |
| Hosting | Vercel |
| iPhone app | Capacitor 8, branch `app-store` (in progress) |

## Product

What we are building, for whom and why: [docs/PRD.md](docs/PRD.md).

## Status

A family project that started at our kitchen table in October 2026 and is now open for everyone. Free to use. The native iPhone app with a home screen widget is on its way to the App Store.

Built by [Ondřej Steiger](https://github.com/steigerondrej) with [Claude Code](https://claude.com/claude-code).

## License

Source available for reference, all rights reserved. See [LICENSE](LICENSE). Found a security issue? See [SECURITY.md](SECURITY.md).
