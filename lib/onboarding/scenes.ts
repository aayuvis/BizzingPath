/**
 * OWNER REVIEW: the three situations in the start. Written for this step, not taken from the
 * lessons: a quiz question makes no sense before its lesson. Each one stands on its own, offers
 * three things a capable person really does, and leads to the lesson named in `item`.
 */
import type { RoleId } from "./config";

export interface Scene {
  item: string;
  setup: string;
  ask: string;
  /** `read` is how that answer is read here, shown after the tap. */
  options: { text: string; read: string }[];
  best: number;
}

const OWN_WORK: Scene[] = [
  {
    item: "0.3",
    setup: "Your manager wants a report by Friday. You already know you can’t finish it by then.",
    ask: "What do you say?",
    options: [
      { text: "“I’ll do my best.”", read: "Heard as yes. On Friday it becomes a missed promise." },
      { text: "“Friday will be difficult.”", read: "Heard as hard, but still yes." },
      { text: "“Not by Friday. You’ll have it Tuesday.”", read: "A clear no with a date. That’s read as reliable." },
    ],
    best: 2,
  },
  {
    item: "0.6",
    setup: "You’re in a meeting. People talk fast and nobody pauses. You have a point to make.",
    ask: "What do you do?",
    options: [
      { text: "Say “Can I add something?” and start talking", read: "Read as engaged. Politely cutting in is normal here." },
      { text: "Wait for a pause, so I don’t interrupt", read: "The pause may never come, and silence is read as nothing to add." },
      { text: "Send my point by email after the meeting", read: "Useful, but often late. The room may have decided already." },
    ],
    best: 0,
  },
  {
    item: "1.1",
    setup: "A vice president stops you: “Are we on track?” You are, but there’s one risk.",
    ask: "What do you say first?",
    options: [
      { text: "What’s happened so far, so the risk makes sense", read: "They wait for the answer, and start to worry." },
      { text: "“Yes, with one risk.”", read: "The answer comes first. That’s read as being in control." },
      { text: "“It’s a bit complicated.”", read: "Heard as no." },
    ],
    best: 1,
  },
];

const LEADS: Scene[] = [
  {
    item: "3.3",
    setup: "Your team has debated a choice for 40 minutes. They’re split. You have most of the facts, not all.",
    ask: "What do you do?",
    options: [
      { text: "Ask for the missing facts and meet again next week", read: "Careful, but read as slow. The team hears that you’re not sure." },
      { text: "Decide now, and say why", read: "Read as leadership, even by the people who wanted the other option." },
      { text: "Talk to each person alone, then decide", read: "Fair, but the room leaves without an answer." },
    ],
    best: 1,
  },
  {
    item: "3.4",
    setup: "On Thursday you need senior leaders to say yes to something big.",
    ask: "Where does most of your effort go?",
    options: [
      { text: "Talking to each of them before Thursday", read: "The yes is usually won before the meeting starts." },
      { text: "Building the strongest presentation I can", read: "Good slides help. A surprised room still says “let’s think about it.”" },
      { text: "Getting my boss to speak up for me in the room", read: "It helps, but the idea is then read as your boss’s." },
    ],
    best: 0,
  },
  {
    item: "4.3",
    setup: "Your project will be three weeks late. Tomorrow you present to the leadership team.",
    ask: "What comes first?",
    options: [
      { text: "What’s going well, then the delay", read: "The delay sounds hidden, and they stop trusting the good news." },
      { text: "The background, so they understand why", read: "It sounds like an excuse before they know the problem." },
      { text: "The delay, then the plan", read: "Bad news first, with a plan, is read as control." },
    ],
    best: 2,
  },
];

export const scenesFor = (role: RoleId): Scene[] => (role === "ic" ? OWN_WORK : LEADS);
