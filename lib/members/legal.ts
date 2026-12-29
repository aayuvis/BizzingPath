/**
 * DRAFT FOR A LAWYER. Nobody qualified has read these words yet. The points marked CHECK need a decision.
 * Keep them true: what is stored is server/members and supabase/migrations/0002_members.sql.
 */
import { SELLER, SUPPORT, TRIAL_DAYS } from "./plans";

export const UPDATED = "December 28, 2026";

// CHECK: the company's state and postal address, and which state's law applies.
export const TERMS = [
  { h: "Who we are", p: [`Uprooters Club is sold by ${SELLER}. Write to us at ${SUPPORT}.`] },
  { h: "What you get", p: ["Lessons, videos and practice tools about work in the United States. The videos, the opening questions and your first lesson are free. The rest is for members.", "It is education. It is not legal, immigration, tax or medical advice, and it can’t promise you a job, a raise or a promotion."] },
  { h: "Joining", p: ["You must be 18 or older and use your own email. A membership is for one professional.", `New members get ${TRIAL_DAYS} days free, once each. You add a card to start. If you don’t cancel in those ${TRIAL_DAYS} days, the first payment is taken on the date shown when you joined.`] },
  { h: "Renewal", p: ["A membership renews by itself, every month or every year, at the price shown when you joined, until you cancel.", "If the price is going to change, we email you before it does, in time to cancel."] }, // CHECK: the notice period
  { h: "Cancelling", p: ["Cancel any time on the Me page, in two taps, or write to us. You don’t have to give a reason.", "Cancel in the free days and you pay nothing. Cancel later and it stays open until the end of the time you’ve paid for. Nothing more is charged."] },
  { h: "Refunds", p: ["Not for you? Write to us within 14 days of a payment and we refund that payment in full. After 14 days we don’t refund part of a month or year, unless the law says we must."] }, // 14 days: decided by the owner, 27 Dec 2026
  { h: "Codes", p: ["A code works once for each member, while places last, and can’t be sold or joined with another. A tester’s free months need no card and end by themselves."] },
  { h: "Fair use", p: ["Please don’t share your account, copy the lessons in bulk, or sell them. If someone does, we may close the account. We refund the time left unless it was closed for that."] },
  { h: "Our responsibility", p: ["We work to keep everything correct and open, but we can’t promise it never fails. As far as the law allows, the most we owe you is what you paid us in the last 12 months.", "Nothing here takes away rights the law gives you."] },
  { h: "Changes", p: ["If these terms change in a way that matters, we email members before it happens."] },
];

export const PRIVACY = [
  { h: "The short version", p: ["Your lessons, answers and notes stay on your device. We keep your email and your plan. We count visits and which lessons get used, without knowing whose. We don’t sell anything about you, and there are no ads."] },
  { h: "On your device", p: ["Your progress, answers, saved phrases and anything you type into a tool are kept in your browser. We can’t see them. Erase them any time on the Me page.", "When you practise speaking, your recording stays on your device and is deleted when you move on.", ...(process.env.NEXT_PUBLIC_COACH_URL ? ["The rehearsal coach is different, and off until you turn it on: your recorded answer goes to our server and an AI service to be scored. We don’t keep it."] : [])] },
  { h: "What we keep, if you join", p: ["Your email, your plan, whether it is active, its dates, the day you agreed to renewal, and the ids Stripe gives your payments. That is all.", "To stop misuse we count sign-in tries for up to two days, and remember that a tester code was used. Both are kept as scrambled marks, not as your email or address."] },
  { h: "Counting visits", p: ["We count how many visits we get, the country and kind of device they come from, the kind of site that sent them, and which pages, lessons and videos are opened and finished. We keep only totals for each day: “lesson 1.4 was finished 12 times”. No name, email, internet address or id is kept with them, so we can’t tell which visit was yours, and nothing you type or say is counted.", "To count a device once a day, your browser keeps one date. We use no cookies and no other company’s counter. If your browser sends “Do Not Track” or Global Privacy Control, we don’t count it at all."] },
  { h: "What we never ask", p: ["Your visa or immigration status, religion, caste, health, age or family plans."] },
  { h: "Who helps us", p: ["Stripe takes payments and keeps your card details; we never see your card number. Supabase keeps the member list. Cloudflare runs our server. Resend sends the sign-in emails. GitHub serves this website. Each may see your internet address, as any website does, and handles data under its own privacy policy."] },
  { h: "Deleting your account", p: ["Me, then Delete my account. Your email and plan are deleted from our member list straight away and any payment stops. Stripe keeps payment records for as long as tax and payment law requires."] },
  { h: "Your rights", p: [`Ask us what we hold, correct it, or have it deleted: ${SUPPORT}. We answer within 30 days.`] }, // CHECK: California, EU and UK wording
  { h: "Who this is for", p: ["Uprooters Club is for adults at work. It isn’t for anyone under 18."] },
  { h: "Changes", p: ["If we start keeping anything new, this page changes first, and we email members."] },
];
