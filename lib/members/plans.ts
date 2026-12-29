/** Membership, as the app's screens and server/members both read it. Prices are not here: the server's settings hold them and the screens ask. */
export const PLANS = {
  yearly: { interval: "year", label: "Yearly", per: "year" },
  monthly: { interval: "month", label: "Monthly", per: "month" },
} as const;
export type Plan = keyof typeof PLANS;
export const isPlan = (x: unknown): x is Plan => x === "yearly" || x === "monthly";

/** In cents, from the server. */
export type Prices = Record<Plan, number>;

export const TRIAL_DAYS = 7;
export const TESTER = { months: 3, max: 25 } as const;
/** Changes whenever the words beside the tick box change: it is saved with each yes. */
export const CONSENT = "2026-12-27";
/** The box for news by email. Never ticked for them. Its words are saved with each yes, so change them only for a reason. */
export const NEWS = "Email me about new books and tools from Bizzing LLC. I can stop any time.";

/** Keep it true: the notes in lib/founders.ts are the founders' own words. The lessons are not part of this promise. */
export const PROMISE = {
  title: "Lived, not generated.",
  text: "Every founder’s note happened to a real person. We use AI for the pictures and voices, never for those stories.",
} as const;

export const SELLER = "Bizzing LLC";
export const SUPPORT = "hello@uprootersclub.com";

export const money = (cents: number) => `$${(cents / 100).toFixed(cents % 100 ? 2 : 0)}`;

/** What the Worker says about a member. No name, no progress, no answers. */
export interface Member {
  email: string;
  plan: Plan | "tester" | null;
  status: "none" | "trialing" | "active" | "past_due" | "ended" | "tester";
  /** Open now. */
  open: boolean;
  /** Open until (ISO), with the days of grace already in it. */
  until: string | null;
  /** The next payment, or the end of a trial (ISO). */
  renews: string | null;
  /** Set when they have cancelled: it stops on this day. */
  ends: string | null;
  /** Can still have the free week. */
  trial: boolean;
  /** Said yes to news by email. Null until 0004_news.sql has been run. */
  news?: boolean | null;
}

/** Set at build time. Unset, the app has no login, no lock and no price. */
export const MEMBERS_ON = !!process.env.NEXT_PUBLIC_MEMBERS_URL;
/** Built for a private try: members show only on a device that opened /join/?try=1. Everyone else sees the app as it was. */
export const TRIAL_RUN = MEMBERS_ON && process.env.NEXT_PUBLIC_MEMBERS_TRIAL === "1";
