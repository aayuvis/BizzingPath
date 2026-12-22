# Rehearsal coach (pilot)

Hears a rehearsal, scores it against the lesson's own scoring lines, and gives one line to change. Five India rehearsals (`lib/coach/pilot.ts`).
**Not running anywhere.** Hosting it is a paid service, so it needs the owner's go-ahead and account.

| File | Does |
|---|---|
| `score.ts` | The instructions, and the checks on every reply: no quote that wasn't said, no made-up day or number in a rewrite, no score for silence, distress or another subject |
| `gemini.ts` | The one place that knows the AI vendor. Swap this file to change vendor |
| `handler.ts` | The door: app's address only, pilot codes, size limits, daily and monthly limits |
| `worker.ts`, `wrangler.toml` | The wrapper for Cloudflare Workers |

## Privacy
The recording and the words live only inside one request. Nothing is logged or saved here; the counter keeps the pilot code, today's count and this month's spend.
The key must belong to a project with billing on: on the unpaid tier the vendor may use and review what is sent. On the paid tier it still keeps limited logs for abuse checks.

## Limits
`COACH_PER_DAY` per code, `COACH_MONTHLY_USD` for everyone. Money is set aside before each call, so many calls at once can't pass the cap. A failed call keeps its $0.05 set aside until the month ends. Set a budget alert with the vendor too.
Codes are the only lock: make them long and random, one per tester.

## Test it
```bash
npx vitest run coach                     # checks and limits, no AI call
npm run e2e:coach                        # the screens, with a stand-in coach
python3 tools/voice/eval.py              # makes the test recordings ready
COACH_MODEL=… NODE_USE_ENV_PROXY=1 npx tsx scripts/eval-coach.ts    # real scoring of 20 answers and 6 trick cases (costs cents)
```
`tests/eval/human.json` (`{"a1":[1,2,3,4],…}`) holds a person's scores. Pass mark: average gap under 0.7 (BUILD.md §7.6). Without it the run compares with what each answer was written to score, which is a smoke test and not proof.

## Go live (after a yes)
```bash
cd server/coach
npx wrangler secret put COACH_KEY && npx wrangler secret put COACH_CODES
npx wrangler deploy        # fill in wrangler.toml first
```
Then build the site with `NEXT_PUBLIC_COACH_URL` set to the address it prints. To switch the pilot off, build without it.
