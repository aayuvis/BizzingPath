/**
 * Founders' notes: what the people behind the app went through themselves.
 * `quote` is the founder's own words, dictated, only cut and tidied; never add to it.
 * `tryThis` is the app's, not the founder's, and the screen keeps the two apart.
 * Employers and colleagues are never named. `item` is a framework lesson; `href` a room in the app.
 */
export interface FounderNote {
  id: string;
  title: string;
  quote: string[];
  /** Which paragraph stands on a card by itself. The first, unless said. */
  lead?: number;
  tryThis: string;
  /** Another of the founder's pictures for this story, "/art/founder-aayush-car.webp". Their main one, unless said. */
  photo?: string;
  item?: string;
  href?: { to: string; label: string };
}
export interface Founder {
  id: string;
  /** First name only. No surname, no employer. */
  name: string;
  role: string;
  schools: string[];
  /** Countries lived and worked in, as the founder listed them. */
  places: string[];
  /** A square picture, "/art/founder-aayush-sea.webp". The first letter stands in until there is one. */
  photo?: string;
  /** Shown beside "notes are coming" while there are none. */
  waiting?: string;
  /** Empty until the founder has told a story and read it back. */
  notes: FounderNote[];
}

export const FOUNDERS: Founder[] = [
  {
    id: "aayush",
    name: "Aayush",
    photo: "/art/founder-aayush-sea.webp",
    role: "President",
    schools: ["IIT", "IIM"],
    places: ["India", "Australia", "Germany", "US", "Singapore"],
    notes: [
      {
        id: "who-its-for",
        lead: 2,
        title: "Who is Uprooters Club for?",
        quote: ["Uprooters Club is for anyone who has uprooted their life and replanted it elsewhere.", "It could be from one geography to the other. It could be from an international location to the US. It could be from one level of your work to another, or from one industry to the other. It’s all about taking bold risks, but finding yourself in an uncomfortable situation.", "I’ve uprooted myself almost every other year, be it geographically, be it in terms of levels, be it industry, and replanted. And I could have used a friend.", "That’s what Uprooters Club is. It’s a friend for people who love to uproot and replant themselves."],
        tryThis: "What did you uproot last: a country, a level, an industry? Think of the talk it’s about to bring you, and practice that one first.",
        href: { to: "/coach", label: "Open Coach" },
      },
      {
        id: "feed-your-learning-soul",
        lead: 2,
        title: "Feed your learning soul",
        quote: ["In today’s information-packed, busy and uncertain world, we as professionals often forget to feed our learning soul.", "Working the mind is the same as working the body. Daily habits show small improvements in a short time. Stacked over a month, three months and a year, they give significant gains.", "Micro information that gives you a kick, but compounds through repetition. Five minutes a day, over 200 days."],
        tryThis: "Pick one five-minute slot you already have: the coffee, the train, the parking lot. Use the same one tomorrow.",
        href: { to: "/daily", label: "Today’s cards" },
      },
      {
        id: "catch-up-sometime",
        photo: "/art/founder-aayush-venice.webp",
        title: "“We should catch up sometime”",
        quote: ["When I came here, people were overly friendly, and I mistook their friendliness as being authentic.", "When they said we should catch up sometime, they didn’t really mean that. They just were being friendly."],
        tryThis: "Name a day: “Coffee Thursday?” If they pick a time, they meant it.",
        item: "0.8",
      },
      {
        id: "outcome-first",
        photo: "/art/founder-aayush-city.webp",
        lead: 1,
        title: "Germans want the process. Americans want the outcome.",
        quote: ["The Germans want you to take them through the entire process first. They want to build trust before they come to the outcome.", "Americans want you to come to the point. They want the outcome first."],
        tryThis: "In your next update, say the last line of your story first. Then stop.",
        item: "1.1",
      },
      {
        id: "keep-your-directness",
        photo: "/art/founder-aayush-car.webp",
        title: "Don’t lose your directness",
        quote: ["I was too direct. I would say things as they are. People got offended.", "It actually helped me climb in my career as well. But I could have massaged it a little bit better.", "Directness is a big plus in a culture where things are very indirect. One should not lose it."],
        tryThis: "Keep the point. Change the first five words: “I see it differently, because…”",
        item: "1.7",
      },
      {
        id: "what-to-wear",
        photo: "/art/founder-aayush-city.webp",
        title: "Six years to learn what to wear",
        quote: ["People judge you by appearance. It took me a good six, seven years to understand what to wear and how to wear it.", "I went to Nordstrom and got myself dressed through a stylist."],
        tryThis: "Ask a store stylist for one work outfit. Many big stores do it free. Ask first.",
        href: { to: "/dress", label: "Open Dress Sharp" },
      },
      {
        id: "all-the-senses",
        photo: "/art/founder-aayush-car.webp",
        title: "They notice more than your clothes",
        quote: ["Americans are very sensitive in all the senses. Wear deodorant. Wear perfume. Properly groomed hair. Everything.", "First appearances can often make or break your career."],
        tryThis: "Deodorant every day, including on video days. Go light on perfume: some offices ask for none.",
        item: "0.7",
      },
      {
        id: "the-accent",
        photo: "/art/founder-aayush-car.webp",
        title: "The accent was always against me",
        quote: ["An accent is one thing that was always against me. I still have an accent.", "Certain words, people couldn’t even understand."],
        tryThis: "Write down the next word someone asks you to repeat. Practice that one, not your whole accent.",
        href: { to: "/accent", label: "Practice words" },
      },
      {
        id: "a-different-market",
        photo: "/art/founder-aayush-venice.webp",
        title: "It isn’t the market you left",
        quote: ["I saw a big gap between the Germans and the Americans. The Germans imposed too much of what they knew about the German market onto the US market, without understanding it.", "So understand not just the office. The overall market dynamics might be different from your home country."],
        tryThis: "Before you say “back home we…”, ask one customer or one salesperson how it works here.",
        item: "3.11",
      },
      {
        id: "ivy-league-of-india",
        photo: "/art/founder-aayush-venice.webp",
        title: "Nobody knows your college",
        quote: ["People don’t know what IIT means. So you always have to say: look, it’s the Ivy League of India.", "But you have to be careful, because it could come off as bragging. How to position that, in a subtle way, is really critical."],
        tryThis: "One line, once: “It’s an engineering school in India, a bit like MIT here.” Then talk about the work.",
        item: "2.3",
      },
      {
        id: "more-than-one-america",
        photo: "/art/founder-aayush-venice.webp",
        title: "There’s more than one America",
        quote: ["It’s not just how to address a Californian. If you have people from the Midwest, people from New York, understand the difference between them, and you can communicate more effectively."],
        tryThis: "Ask a colleague “Where did you grow up?” and then “What’s different about working here?”",
        item: "0.8",
      },
      {
        id: "different-groups",
        photo: "/art/founder-aayush-city.webp",
        title: "One message won’t fit every department",
        quote: ["I had to work across different departments in the US for the first time. Directness really didn’t help.", "It was more about massaging the message to different groups, and being more tactical."],
        tryThis: "Before a big meeting, tell each group what it means for them, one at a time.",
        item: "3.4",
      },
      {
        id: "call-them-by-name",
        title: "Call them by name",
        quote: ["Go around the office. Be a present leader. Call people by name. Ask about their family, ask how their week has been.", "Small talk is needed, but it cannot be the majority of the conversation, like it happens in India. And it cannot be just going for a pint, like Germany.", "A good leader will link the two."],
        tryThis: "Two minutes on their week, then the work, then one friendly line to close.",
        item: "3.12",
      },
      {
        id: "the-bias",
        photo: "/art/founder-aayush-car.webp",
        title: "The bias works both ways",
        quote: ["I worked in the commercial part of the organization. The bias was: how can a non-American negotiate within an American culture?", "But people also know that you come from a good education background. There are always certain biases that one has to work against."],
        tryThis: "Bring one number from a deal you closed here. It answers the question nobody asks aloud.",
        item: "2.4",
      },
      {
        id: "two-kinds-of-push",
        photo: "/art/founder-aayush-city.webp",
        title: "Two ways to push AI, both wrong",
        quote: ["There are two extremes. One is: just do it, but I’m not going to do AI myself.", "The other one was a little bit like me, who would go very deep into AI and then tell the team to do everything with AI. That would also lead to a failure."],
        tryThis: "Before you ask the team to use it, show them one thing you did with it this week, and one thing it got wrong.",
        href: { to: "/journeys/ai", label: "Working next to AI" },
      },
      {
        id: "where-humans-come-in",
        photo: "/art/founder-aayush-city.webp",
        title: "Where should the humans come in?",
        quote: ["Find the right, meaningful places where AI can come in, where humans should, where the leader should, where I should. What’s my role in this process?"],
        tryThis: "Take one piece of work and write a name next to every step: the machine, a person, the lead, you.",
        href: { to: "/tools/who-does-what", label: "Who does what" },
      },
      {
        id: "still-by-hand",
        photo: "/art/founder-aayush-city.webp",
        title: "Some things still need to be done by hand",
        quote: ["There was a lot of slop. The creative images weren’t on brand.", "So it’s finding that right rhythm: where to use AI, what humans should prompt, what humans should look at, how to enforce quality checks in a creative process.", "Some things still need to be done by hand, like basic photo shoots."],
        tryThis: "Name one thing your team will keep doing by hand this year, and say why.",
        href: { to: "/tools/two-minutes", label: "The two-minute check" },
      },
      {
        id: "everyone-can-use-help",
        title: "Everyone can use help, at every level",
        quote: ["It’s really important to consistently look for help, even at manager, director, VP, president level.", "Everyone can use help, especially in different parts of their career."],
        tryThis: "Who helps you now? If the only name is your boss, that help leaves when one of you does. Ask one more person this week.",
        item: "2.2",
      },
    ],
  },
  {
    id: "amrita",
    name: "Amrita",
    photo: "/art/founder-amrita-terrace.webp",
    waiting: "/art/founder-amrita-street.webp",
    role: "Vice President",
    schools: ["IIT"],
    places: ["India", "Germany", "US"],
    notes: [],
  },
];

export const NOTES = FOUNDERS.flatMap((f) => f.notes.map((n) => ({ ...n, by: f.name, role: f.role, photo: n.photo ?? f.photo, short: n.quote[n.lead ?? 0] })));
