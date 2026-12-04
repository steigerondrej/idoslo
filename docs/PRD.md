# iDošlo: Product Requirements (PRD)

*Version 1.0, December 2026. Living document.*

## 1. Problem

Households forget groceries for two reasons:

1. **Capture.** Someone notices the milk ran out but doesn't write it down: no paper at hand, the note gets lost in a chat, the app takes too long to open.
2. **Shopping.** The item is on a list, but it gets missed in the store: the list is long and unsorted, or it lives on someone else's phone.

## 2. Goal

**One shared list for the whole household, on everyone's phone, always in sync.** Adding an item takes under 5 seconds. In the store, the list is sorted by category and easy to tick off with one hand.

## 3. Users

- **Primary:** couples and families who shop for one household (2–5 people), mostly on iPhone.
- **Secondary:** flatmates and anyone who shares errands with others.

## 4. Success metrics

| Metric | Target |
|---|---|
| Household uses the app instead of paper or chat after 4 weeks | every member adds items at least 3× a week |
| Time to add an item | under 5 s |
| Invited person who actually joins the basket | 70 % |
| Baskets still active after 4 weeks | 40 % |

## 5. Scope

### In (MVP, live)

- **Basket:** create one, invite others by link, code or QR. Several baskets per phone. Real-time sync.
- **No account:** name and avatar only (anonymous sign-in). Return to a basket on a new phone with the code.
- **Adding items:** free text, several items at once, quantity parsing (“2 milks”, “1 kg tomatoes”), automatic category and emoji from a built-in catalogue (Czech and English), duplicates merged.
- **In-store mode:** large tiles, screen stays awake, tick off into the cart, close the trip into history.
- **Offline:** list cached on the phone, changes queued and sent when back online.
- **Favourites and frequently bought items**, shopping history by day.
- **Personalisation:** three themes, light and dark mode, Czech and English.
- **Privacy:** delete my data in-app, privacy page.

### Next

- Native iPhone app (Capacitor) with a home screen widget and push notifications (“Ann added 3 items”).
- Links that open the basket straight in the app (universal links).

### Out (for now)

Voice dictation, recipes, prices and budgets, aisle order of a specific store, loyalty cards.

## 6. Non-functional requirements

- **Fast:** the list opens instantly from cache, even without signal.
- **Private:** a basket is visible only to its members (row-level security in the database). No e-mail, no phone number, no tracking ads.
- **Free to use.** No paywall in the MVP.
- **Works everywhere:** any modern mobile browser, installable to the home screen.

## 7. Open questions

- Global brand name ahead of the App Store launch.
- Protection against bot sign-ups before public promotion.
- Monetisation once there is traffic (not before).
