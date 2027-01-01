# Members: login and payment

Seller: Bizzing LLC. $69 a year or $6.90 a month, 7 days free, card first.
The app talks only to this Worker; the Worker talks to Supabase (sign-in codes, one small table) and Stripe.
It is off until the site is built with `NEXT_PUBLIC_MEMBERS_URL`.

## What it keeps
An email, a plan, a status, dates and Stripe's ids (`supabase/migrations/0002_members.sql`). Lessons, answers and progress never leave the device.

## Known limit: the lock is on the screen only
The site is public (GitHub Pages) and so is this repo. Someone technical can read the lessons without paying, clear their browser to get another "first lesson", or edit what their browser remembers. That stops only when:
1. **The repo goes private** (GitHub Pages from a private repo needs a paid GitHub plan, or move the site to Cloudflare).
2. **Lessons leave the public site.** The build keeps the titles and the free lessons; the rest goes to private storage beside this Worker.
3. **The Worker hands them out**: `POST /lesson` checks the membership, then returns the lesson. The app keeps opened ones for offline use until the membership's date.
Until then: fine for a start, not for keeping anything secret.

## Setting it up, in this order
Do it all in Stripe's **test mode** first (step 7), then once more with the live keys.

1. **Supabase.** New project (keep it separate from other apps). *SQL Editor* → paste all of `supabase/migrations/0002_members.sql` → Run.
   - *Authentication → Sign In / Providers → Email*: on. Email OTP length **6**; expiry 600 seconds.
   - *Authentication → Emails → Templates*: in **both** "Confirm sign up" and "Magic link or OTP", make the message `Your Uprooters Club code is {{ .Token }}`. Remove the link.
   - *Project Settings → API Keys*: copy the project URL and the **secret** key.
2. **Sending email (needed).** Supabase's own sender only reaches your team. Make a Resend account, add `uprootersclub.com`, put the DNS records it shows at GoDaddy, then in Supabase *Authentication → Emails → SMTP* enter Resend's details, sender `hello@uprootersclub.com`. Then *Authentication → Rate Limits*: raise emails per hour from 30 to 90. `CODES_PER_DAY` in `wrangler.toml` is 90 because Resend's free plan stops at 100 a day.
   - Also make `hello@uprootersclub.com` a real inbox. It is on the terms page.
3. **Stripe.** Account in the name of Bizzing LLC, paid out to Mercury. *Developers → API keys*: copy the secret key. Don't make any products: the Worker makes the product, both prices and the cancel page itself.
4. **Cloudflare.** *Workers & Pages → Create → Import a repository* → this repo and its working branch.
   - Name `uprooters-members`, root directory `server/members`, build command empty, deploy command `npx wrangler deploy`.
   - The first build uses `main`, which has no `server/members`, and stops at "root directory not found". Set *Settings → Build → Branch control* to the working branch and turn preview builds off. The next push to that branch builds it.
   - *Settings → Variables and Secrets*, each as type **Secret**:

   | Name | What |
   |---|---|
   | `SUPABASE_URL` | the project URL |
   | `SUPABASE_SERVICE_KEY` | the secret key |
   | `STRIPE_SECRET_KEY` | the secret key |
   | `STRIPE_WEBHOOK_SECRET` | from step 5 |
   | `TESTER_CODE` | any code of 8 letters or more, hard to guess. A new one starts a new 25 places |
   | `REVIEW_LOGIN` | only while Apple or Google review the apps: an address and six digits with a space between, `some-hard-word@uprootersclub.com 000000`. At least 8 letters before the @. It opens a member account for 30 days from each sign-in, and no email is sent. Put the same two in the stores' forms. Delete it when the review is over |

5. **Stripe webhook.** *Developers → Webhooks → Add endpoint*: the Worker's address followed by `/stripe`. Events: `checkout.session.completed`, `customer.subscription.created`, `customer.subscription.updated`, `customer.subscription.deleted`, `invoice.paid`, `invoice.payment_failed`. Copy its signing secret into step 4.
6. **Stripe settings.** *Settings → Billing → Subscriptions and emails*: turn on the email before a free trial ends, the email before a renewal, failed-card emails, and receipts. Failed payments: try again for up to 1 week, then **cancel the subscription**. (Card rules and California's renewal law ask for these notices.) *Settings → Business*: name Uprooters Club, support email, links to `/terms/` and `/privacy/`.
7. **Try it.** Run `NEXT_PUBLIC_MEMBERS_TRIAL=1 ./deploy.sh`: members are hidden except on a device that opened `/join/?try=1` (`?try=0` hides them again). This is also how to hide sign-up again after launch. With test keys, card `4242 4242 4242 4242`: join, look at Me, cancel, delete, use the tester code.
8. **Go live.** Empty the three member tables and *Authentication → Users* in Supabase first, or people who paid with a pretend card keep their access. `NEXT_PUBLIC_MEMBERS_TRIAL` is 0 in `deploy.sh` since 29 December 2026. Change to the live `STRIPE_SECRET_KEY`, add the webhook again in live mode with its new secret, then publish the site with `NEXT_PUBLIC_MEMBERS_URL` set.

Before step 8: a lawyer reads `lib/members/legal.ts` (points marked CHECK), and an accountant says whether to charge sales tax (nothing is added today).

**Worth knowing:** Supabase's free plan pauses a project after a quiet week, and then nobody can sign in. Its paid plan doesn't.

## Changing things
- **News by email** (books and other Bizzing LLC work): only to those who ticked the box, at sign-up or on Me. Run `supabase/migrations/0004_news.sql` once. The list: `select email from public.members where news_at is not null;` Read it fresh before every send, so a no is respected. Each email needs a working way to stop and Bizzing LLC’s postal address; when someone stops there, clear their `news_at` too.
- **Price:** `MONTHLY_CENTS` / `YEARLY_CENTS` in `wrangler.toml`. Screens and Stripe follow. Members keep the price they joined at.
- **Refund:** Stripe → the payment → Refund. Refunding doesn't end the membership: cancel it there too.

## Counting visits
Totals for a day, nothing about a person (`lib/usage.ts`). Setting it up: paste `supabase/migrations/0003_usage.sql` into Supabase → SQL Editor → Run, and put the code it shows into Uprooters Studio. Until then `/count` answers 503 and the app carries on. `/count`: items → ok. `/report`: code, days (1, 7, 30, 90; 1 is today, against yesterday) → the totals; also answers the Studio’s address.

## Endpoints (POST, JSON, only from uprootersclub.com and localhost)
| Path | Signed in | Body → answer |
|---|---|---|
| `/plans` | | → prices |
| `/news` | news: true or false (signed in) | → member |
| `/code` | | email → a code is sent |
| `/verify` | | email, code → sign-in, member |
| `/refresh` | | refresh → sign-in, member |
| `/me` | yes | fresh? → member (`fresh` asks Stripe) |
| `/offer` | yes | code → what it gives |
| `/checkout` | yes | plan, cents, trial, consent, code? → Stripe's page. With the tester code alone → member |
| `/portal` | yes | to: "cancel"? → Stripe's page |
| `/delete` | yes | sure → stops payments, deletes the account |
| `/stripe` | signature | Stripe's messages |

Limits: a code a minute and 5 an hour for an email, 20 an hour for an internet address, 90 a day in all; 8 tries at a code in 15 minutes.

## How it stays right
Every Stripe message leads to one question, "how does this customer stand now?", and that answer is saved. So messages can repeat or arrive in any order. If one never comes, the date passing or the person returning from paying asks again. Access lasts 2 days past a renewal date in case a message is slow, 7 days after a failed card, and to the exact day after cancelling.

Tests: `npx vitest run members`, `npm run e2e:members`.

## Films and cartoons (Cloudflare R2)

`/media/watch/…` hands out the films in `data/watch/media.json` from the bucket `uprooters-media` (binding `MEDIA` in `wrangler.toml`; the bucket stays private). One that isn't there yet is copied once from the repository. After adding or changing a film: `npx tsx scripts/media.ts`, commit, push, then open it once. A changed film gets a new version, so nobody is left with the old one for more than a day.
