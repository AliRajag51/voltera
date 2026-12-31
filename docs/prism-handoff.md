# PRISM handoff

Approved by the owner for production on 2026-12-31.

> A push to `main` deploys to production.

This repository is public. Never commit the PRISM plugin files or ZIPs (they contain setup
keys), `.env` files, `wp-config.php` values or the test cookie value. Ask the owner for access.

## What exists

| Part | State |
| --- | --- |
| PRISM Gate plugin 0.2.5-client (WordPress) | Active and paired, held off for shoppers |
| PRISM Checkout plugin 0.1.6.9 (WordPress) | Active, not connected, hidden from shopper pages |
| Our mu-plugin 1.4.0, `integrations/wordpress/mu-plugins/voltera-prism-access.php` | Installed on live WordPress, dormant while PRISM is off |
| Storefront code | On this branch only, off unless `PRISM_GATE=on` |

The mu-plugin is **not** deployed by Vercel. After changing it here, it has to be installed on
WordPress separately: back up the live file first and check the PHP syntax before replacing it.

## How it works

1. A visitor opens a page on www. `src/middleware.js` looks for a valid `prism_pass` cookie.
2. Without one: `/api/prism/start` → `https://volterasciences.com/?voltera_prism=<state>`,
   where PRISM shows its entrance if needed.
3. WordPress sends back a signed answer to `/api/prism/return`, which sets a 30-minute pass
   and returns the visitor to the page they wanted. A bad answer shows a "try again" page.

- Every page needs PRISM, home included, except those in `PRISM_OPEN`: policies, contact,
  account and track-order. They must not list products.
- Shop, product, cart, checkout and COA pages also still need sign-in.
- The old 21+ pop-up (`ResearcherGate.jsx`) also starts analytics. Passing PRISM counts as
  accepting it, so do not simply delete it.
- Both sides sign with the existing bridge key. The pass and answer formats are in
  `src/lib/prism-pass.js`; change them there and in the mu-plugin together.

The mu-plugin also covers:

- **Emailed payment links:** go through PRISM and return to the same order. The order key is
  never sent to PRISM.
- **Payments under way:** signed card returns and Zelle confirmations for orders under two
  hours old are recorded without a PRISM session. New purchases always need approval.
- **PRISM outage:** calls stop after 3 s (6 s for order approval), with one retry for quick
  failures of repeatable checks. After two failures in a row, calls fail at once for 15 s, then
  one request tests whether PRISM is back. Checkout shows a clear "temporarily unavailable"
  message. Verification is never skipped, so new visitors and orders wait.

## Switches

| Switch | Where | Now | Live |
| --- | --- | --- | --- |
| `PRA_KILL_SWITCH` | `wp-config.php` | `true` (except for the owner's test browser) | `false` |
| `PRISM_GATE` | Vercel, production | not `on` | `on` |
| `VOLTERA_PRISM_CHECKOUT` | `wp-config.php` | not set: automatic | not set (`'off'` hides PRISM Checkout, `'live'` forces it) |

## What is left

1. Get PRISM's answers from the owner, and change the code if an answer needs it.
2. A person passes the real entrance once in the test browser. It has terms and a human check,
   so it cannot be automated. An admitted visit against the real PRISM service is untested.
3. Get the owner's final approval.
4. Go live in this order: set `PRA_KILL_SWITCH` to `false`, then set `PRISM_GATE=on` in Vercel
   and merge PR #5, so there is one redeploy. Check the entrance, home, sign-in, cart and
   checkout. The owner places one small real card order and refunds it.
5. PRISM Checkout pairs only once Gate is live, on a WordPress admin visit. Shoppers see it by
   itself once PRISM approves payments and enables direct checkout (checked every five minutes).
   Before that it would hide the checkout form for every payment method.

Owner's decisions to keep: leave the privacy and policy pages as they are, and keep Voltera
Sciences' own shipping protection policy.

## Rollback

1. Set `PRA_KILL_SWITCH` to `true`. Visitors and orders flow again, even during a PRISM outage,
   and pages that needed PRISM show the 21+ pop-up. The open pages have no pop-up until step 2.
2. Roll Vercel back to the previous production deployment. The pop-up is back everywhere.

Never deactivate the PRISM plugins, and never remove the mu-plugin while Gate is active: Gate's
own off switch does not release checkout, the mu-plugin does.

## Working locally

Put `PRISM_LOCAL_PREVIEW="on"` in `.env.local` and run `npm run dev`: no PRISM and no 21+ pop-up.
It works in `next dev` only. Built sites ignore it, on Vercel and anywhere else. Checkout itself
is on the live WordPress, so it always asks for PRISM.

## Tests

```sh
node --test tests/*.test.mjs      # unit tests
npm run build                     # needed before the route checks
node tests/prism-routes.mjs       # storefront routes, switch on and off, and the rollback
```

The route checks start two local servers on ports 4311 and 4312. They read the catalogue from
WordPress, so they need `.env.local`.

WordPress rig (a local WordPress with a simulated PRISM; never touches the live site):

```sh
# Unzip the PRISM Gate plugin into tests/wordpress/prism/gate (git-ignored)
node tests/wordpress/prism/start.mjs         # wait until it says it is ready
node tests/wordpress/prism/checks.mjs        # normal running, and PRISM switched off
node tests/wordpress/prism/checks.mjs down   # PRISM outage
```

Run the two check groups one after the other: they share one outage record.
