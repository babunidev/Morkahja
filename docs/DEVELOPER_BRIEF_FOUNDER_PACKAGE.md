# Developer brief — the founder package (D-088)

**Direction:** Babuni, 2026-12-07. **Written by:** Claude Code (Claude Opus 5.5), manager session. **Status:** built 2026-12-07, not released. Frame and die are Babuni's final art; both names are working names. Switched off; the sale starts only when Babuni says so.

## What Babuni decided

- **Founder package, €19.99, 100 copies:** every expansion now and later, the homelands, all dice, and a frame and die only founders get.
- **Complete package, €14.99:** the same without the founder extras, offered once the founder package is sold out.
- One price everywhere, taxes included. Stripe shows the buyer's currency where it can.
- Babuni makes the frame and the die. Until then: placeholders.

## Stripe (live, not secret)

| SKU | Price | ID |
|---|---|---|
| `bundle_founder` (new) | €19.99 | `price_1Uk571DCrMHQh4eQ498384dD` |
| `bundle_complete` | €14.99 | `price_1Uk5C6DCrMHQh4eQ04JM2KRG` |

Change nothing in the live Stripe account. Use test mode only.

## Details proposed by the manager session

Defaults: change them if the code gives a good reason, and say so in the report.

**Sale switch.** One server setting, off by default, decides whether the packages are offered. Off: no shop entry, and the server refuses new checkouts for both packages. Grants for paid checkouts always work.

**Which package is offered.** The server decides: founder while copies are left, otherwise complete. While every remaining copy is held by an open checkout, the shop says so instead of already offering the complete package. A refunded copy does not return to sale by itself.

**The limit of 100.**
- Count paid founder purchases plus open reservations, under a lock, when a checkout starts. No 101st checkout may start.
- A reservation belongs to a Checkout Session with a short expiry (`expires_at`; Stripe's minimum is 30 minutes). Release it on `checkout.session.expired`, and also by time, in case that event never arrives. Release by time only after asking Stripe whether the session was paid or is still open.
- The same player starting again reuses or replaces their own reservation, so nobody can block copies by clicking repeatedly. Limit it to one per account.
- A failed call to Stripe leaves no reservation behind.
- Delayed payment methods finish after `checkout.session.completed`. Either allow only immediate methods for this package, or keep the reservation until `async_payment_succeeded` or `async_payment_failed` and handle both.
- A paid checkout is always granted, even if something went wrong and it is number 101. Log that loudly.
- If the live webhook needs more event types, list them in the report. Babuni enables them.

**Who can buy.** One founder package per account. An account that already has the complete package or the old expansions bundle may still buy the founder package. An account with a founder package is not offered the complete package.

**The grant.** In the existing purchase transaction: all expansions (add `bundle_founder` to `ALL_EXPANSIONS_SKUS`, so later expansions follow), all normal paid dice, a founder mark on the player, the founder die and the founder frame. Exactly once, like the other purchases.

**The founder die.** A new dice ID that only founders can own. It must not be in `PAID_DICE_IDS`, the dice bundle, the gem unlock or the single dice checkout. The dice shop shows it only to founders.

**The founder frame.** A new frame ID. Only founders see it in avatar creation and Edit avatar, where it costs no gems. The server refuses it for everyone else. Random frame choices, presets and bots never use it. Everyone can see it on a founder's avatar.

**The shop.** One entry at the top of the Expansions menu: name, price, what is included and a buy button. Short text: "Every expansion, now and later", "All dice" and the founder extras. Players never see how many copies there are or are left, and the API does not send it (Babuni, 2026-12-07). A founder sees a short thank-you there instead.

**Working names:** "Frame of the First Accord" and "Confluence" (die). Babuni has not confirmed them.

**Placeholders.** Reuse or recolour existing art, marked as a placeholder in the code. Final sizes: frame 700 × 700 WebP with a transparent opening; die 512 × 512 WebP, transparent.

## Before the sale starts (not part of this task)

Final art; a real test of the checkout and the currency shown; the VAT question; any new webhook events enabled; Babuni's go-ahead.

## Tests

Two checkouts racing for the last copy; expired, abandoned and repeated checkouts; a failed Stripe call; a paid checkout after its reservation ended; a repeated webhook; one per account; the switch off; the change to the complete package; founder die and frame refused for others through every route. Stripe is faked in tests; never call the live account. Narrow tests plus both type checks (D-084). Screenshots of the shop entry, desktop and phone, from test data.
