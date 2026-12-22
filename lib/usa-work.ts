/**
 * OWNER REVIEW: Understand the US, the deeper half. How the work itself runs in each region,
 * more cities, the same moment said in five places, the work year, and ten industries.
 * Same rules as lib/usa.ts: what is common in a place, never what a person is.
 */
export interface Work { meet: string; no: string; lead: string; dress: string; sell: string; talk: string; say: string }

export const WORK: Record<string, Work> = {
  "new-york": {
    meet: "Starts on time, moves fast, ends with who does what. Phones out isn’t always rude. If you have no point to make, you may be asked why you’re there.",
    no: "You hear it straight: “No, that doesn’t work.” Good. You can fix a no. Come back with a better version the same week.",
    lead: "Be quick and clear. People expect a decision, not a long discussion. Defend your team in public and be tough in private.",
    dress: "Sharper and darker than the rest of the country. Good shoes. Finance and law still wear suits for clients.",
    sell: "Price early, proof early. They’ve seen five others this week. Say why you’re different in one line.",
    talk: "Food, neighborhoods, the commute, what’s open late.",
    say: "I’ll be quick. We’re losing $200,000 a month, and I know how to stop it.",
  },
  "new-england": {
    meet: "People have read the document and will test it. Expect “How do you know that?” Silence means they’re thinking.",
    no: "It comes as a question: “Have you looked at the data on this?” Answer the question fully, and the no often goes away.",
    lead: "Earn it with knowledge. Admit what you don’t know. Big speeches make people suspicious.",
    dress: "Quiet and classic. Good fabric, no big logos. A proper coat matters from November to March.",
    sell: "Pilot first, contract later. Bring a study, a reference, and one honest weakness.",
    talk: "Weather, sports teams, schools, a summer place by the sea.",
    say: "Here’s what we know, here’s what we don’t, and here’s how we’ll find out by March.",
  },
  capital: {
    meet: "Bigger meetings, more names on the invite. An agenda goes out first and notes come after. The person who says least may be the one who decides.",
    no: "“We’ll need to take that back.” It means others must agree. Ask who, and what they’ll need to see.",
    lead: "Know the process and keep people informed. A surprise in front of senior people costs you more here than anywhere.",
    dress: "The most formal of all the regions. A jacket for first meetings. A badge around the neck is normal.",
    sell: "Government buying has fixed steps, forms and dates. Many firms partner with a company that already sells there.",
    talk: "Where you live, traffic, travel, restaurants. Not who you voted for.",
    say: "Before we decide, who else needs to be comfortable with this?",
  },
  south: {
    meet: "The first ten minutes are about people. Then work moves faster than you’d think. Skip the start and you’ll pay for it at the end.",
    no: "“Let me think on that,” or a warm change of subject. Don’t push in the room. Call the next day.",
    lead: "Know names, families, birthdays. Correct people alone. A thank-you in front of others goes a long way.",
    dress: "Neat and pressed. A little more dressed up than the West. Polished shoes, bright colors are fine.",
    sell: "They buy you, then the product. Visit in person. Ask who they already trust, and get introduced.",
    talk: "College football, family, church events, barbecue, where your people are from.",
    say: "Before we get into it, how did your daughter’s graduation go?",
  },
  florida: {
    meet: "In Miami, a few minutes late and a warm hello. In Tampa or Jacksonville, closer to the rest of the South: on time and friendly.",
    no: "Often a delay: “Let’s talk next week.” Offer a day. If it slips twice, it’s probably a no.",
    lead: "Your team may come from ten countries. Say the rule out loud. What’s obvious to you isn’t obvious to all.",
    dress: "Miami: fitted, stylish, light fabrics. Elsewhere: polo shirts and open collars. Offices are cold, so keep a jacket.",
    sell: "Lunch or dinner before the contract. For Latin America, expect several visits and one family owner who decides.",
    talk: "Where you’re from, food, the beach, storms, property prices.",
    say: "I’m in Miami on Tuesday. Let me take you to lunch, and we’ll go through it.",
  },
  texas: {
    meet: "Friendly start, then straight to it. People like a confident speaker and a big number with a plan behind it.",
    no: "“I don’t think that dog will hunt,” or simply “No, sir.” Clear and without anger. Shake hands anyway.",
    lead: "Stand for something and be present. People follow a boss who shows up at the site, not only on a call.",
    dress: "Dallas is polished. Houston is business casual. Austin wears jeans. Good boots are fine in all three.",
    sell: "Show how it grows their business. Don’t apologize for your price. Keep your word, even when it’s small.",
    talk: "High-school football, barbecue, trucks, land, the heat.",
    say: "I’ll tell you what we can do by June, and you can hold me to it.",
  },
  midwest: {
    meet: "On time, polite, everyone gets a turn. The real view may come after, in the hallway or the parking lot.",
    no: "“Interesting.” “Could be.” “We’ll see.” Ask one person alone: “What would worry you about this?”",
    lead: "Do the work beside them. Don’t talk about your title or your car. Notice the quiet person who fixed it.",
    dress: "Simple and practical. Khakis, a sweater, a company fleece. A real winter coat and boots.",
    sell: "Dependable beats exciting. Offer service, spare parts, a person who picks up the phone. They stay for years.",
    talk: "Weather, the drive in, kids’ sports, the lake, the garden.",
    say: "I may be missing something. What would make this hard for your team?",
  },
  mountain: {
    meet: "Relaxed and on time. Shorter is better. Mornings work well. Friday afternoon doesn’t.",
    no: "Soft in tone, plain in meaning: “I’m not sure that’s for us.” They won’t make a scene of it.",
    lead: "Trust people and leave them alone to do it. Checking every hour feels like an insult.",
    dress: "Clean jeans, a fleece or a light jacket, sturdy shoes. A tie can look like you’re selling insurance.",
    sell: "Show it’s practical and it lasts. In Utah, being introduced by someone they know opens the door.",
    talk: "Skiing, hiking, bikes, dogs, snow on the roads.",
    say: "Try it for thirty days. If it doesn’t help, send it back.",
  },
  southwest: {
    meet: "Early in the day, easy in tone. Many people on the call moved here from somewhere else.",
    no: "Friendly and a little vague. Ask for a yes or a no by a date, with a smile.",
    lead: "Build the team yourself. People are far from their families, so a lunch you organize matters.",
    dress: "Light and casual for ten months of the year. Dress up for hotels, gaming and big clients in Las Vegas.",
    sell: "Fast-growing firms need speed. Say how soon you can start. In Las Vegas, much of the year’s selling happens at trade shows.",
    talk: "Where you moved from, the heat, golf, hiking before sunrise.",
    say: "We can have two people on site by Monday.",
  },
  "southern-california": {
    meet: "Warm, upbeat, a few minutes late because of traffic. Everyone loves the idea. Then check who owns it.",
    no: "Silence after a great meeting. Or “Let’s circle back.” Send one email with a date. No reply is your answer.",
    lead: "Start with what’s good. Ask, don’t order. Respect the hours: a 7 pm message reads as a problem.",
    dress: "Casual with care: good denim, clean sneakers, a fitted jacket. Film and property dress better than they admit.",
    sell: "Story and design first, numbers second. Who introduces you matters more than your brochure.",
    talk: "Traffic, the beach, food trucks, workouts, kids’ activities.",
    say: "I love where this is going. Who owns the next step, and can we say Thursday?",
  },
  "bay-area": {
    meet: "Titles don’t matter much. The most junior engineer may correct the boss. A document or a demo beats slides.",
    no: "“How does this scale?” or “I’d push back on that.” It’s a test, not an insult. Bring reasoning, not rank.",
    lead: "Explain why, then let people choose how. The best ones have other offers, so they stay for the work.",
    dress: "T-shirt, jeans, clean sneakers. A suit says you’re from out of town.",
    sell: "Let them try it free. One respected customer is worth ten pages. Meetings are short: 30 minutes, often on video.",
    talk: "What you’re building, AI, hikes, food, rent.",
    say: "Here’s the rough version. It’s wrong in places. What breaks first?",
  },
  northwest: {
    meet: "Often starts with silent reading. Come with a written page. Quiet people can hold strong views, so ask them by name.",
    no: "“I have some concerns.” Take it seriously: it’s stronger than it sounds. Ask for the concerns in writing.",
    lead: "Think clearly and write clearly. Don’t raise your voice. Show you care about how it’s done, not only what.",
    dress: "Rain jacket, dark jeans, practical shoes. Looking expensive doesn’t help.",
    sell: "Skip the hype. Send details they can check. Environmental claims will be tested, so be exact.",
    talk: "Coffee, hiking, the rain, bikes, pets.",
    say: "I’ve written this up in one page. Could you mark what you disagree with?",
  },
};

/** More cities: [name, x, y, what to know]. */
export const MORE_CITIES: Record<string, [string, number, number, string][]> = {
  "new-york": [["Princeton–New Brunswick", 864, 224, "Pharma and research. Suburban, calmer, many Indian and Chinese families."], ["Buffalo", 779, 184, "Closer to the Midwest than to Manhattan: friendly, modest, snowy."]],
  "new-england": [["Stamford", 876, 206, "Hedge funds and headquarters. Works at New York speed."], ["Providence", 906, 181, "Hospitals, design, universities. Small enough that everyone knows everyone."]],
  capital: [["Northern Virginia", 822, 267, "Defense, cloud, data centers. Some jobs need a security clearance, so read the listing first."], ["Baltimore", 833, 257, "Hospitals, medical research, the port."], ["Wilmington", 849, 243, "Banks and credit cards. Many US companies are registered in Delaware."]],
  south: [["Huntsville", 672, 387, "Rockets, defense, engineers. A small city with a lot of PhDs."], ["Greenville–Spartanburg", 748, 375, "BMW’s big plant and its suppliers. Used to German managers."], ["Louisville", 678, 306, "Shipping, appliances, bourbon."], ["Memphis", 607, 383, "FedEx’s home. Work follows the night flights."], ["Birmingham", 671, 415, "Banking and hospitals."]],
  florida: [["Jacksonville", 777, 475, "Banking, insurance, the Navy. Feels like Georgia."]],
  texas: [["San Antonio", 449, 516, "The military, insurance, health care. Deep Mexican American roots."], ["New Orleans", 614, 501, "Port, energy, tourism. Food and people first. Slower, and proud of it."], ["Oklahoma City", 470, 379, "Energy and aerospace. Humble and very friendly."]],
  midwest: [["Indianapolis", 668, 272, "Pharma, motorsport, logistics."], ["Cincinnati", 698, 284, "Consumer brands. Procter & Gamble is here, and its old marketers are everywhere."], ["Cleveland", 738, 223, "Hospitals and manufacturing."], ["Milwaukee", 631, 200, "Machines, controls, beer. German roots you can still see."], ["Kansas City", 523, 296, "Engineering, animal health, barbecue."], ["St. Louis", 600, 304, "Farm science, health care, defense. They’ll ask which high school you went to."], ["Des Moines", 538, 238, "Insurance and farming."], ["Omaha", 499, 246, "Insurance, railways, Warren Buffett."]],
  mountain: [["Boulder", 339, 267, "Startups, science, natural food."], ["Colorado Springs", 344, 295, "Military and space."], ["Boise", 170, 158, "Memory chips and fast growth. Many people moved from California."]],
  southwest: [["Tucson", 213, 431, "Missiles, optics, a big university."], ["Albuquerque", 302, 377, "National labs. Slower pace, strong local culture."], ["Reno", 90, 235, "Batteries, warehouses, data centers."]],
  "southern-california": [["Inland Empire", 102, 367, "Warehouses. Much of what the ports bring in passes through here."]],
  "bay-area": [["Oakland", 38, 262, "The port, health care, the arts. More down to earth than San Francisco."], ["Sacramento", 56, 248, "State government. Slower, more formal, more process."]],
  northwest: [["Spokane", 171, 64, "Health care and farming. Closer to the Mountain States than to Seattle."]],
};

/** One moment, five places. The point is the same; the wrapping changes. */
export const MOMENTS: { id: string; ask: string; lines: [region: string, line: string][]; keep: string }[] = [
  { id: "disagree", ask: "You disagree with the plan", keep: "Always give a reason and another way. That part travels everywhere.", lines: [
    ["new-york", "“I don’t agree. We tried it in March and lost two clients. Do this instead.”"],
    ["south", "“I like a lot of this. Could I share one thing that worries me a little?”"],
    ["midwest", "“I could be wrong, but have we thought about what happens in the second month?”"],
    ["southern-california", "“Love the direction. What if we changed just the launch date?”"],
    ["capital", "“Before this goes up, there’s one risk I’d want on record.”"]] },
  { id: "chase", ask: "Someone owes you work, and it’s late", keep: "Name the thing and the new date. Never write “as per my last email.”", lines: [
    ["new-york", "“Need the numbers by 3 today. Can you do it?”"],
    ["south", "“Hope you had a good weekend. I’m stuck without those numbers. Could you help me out by 3?”"],
    ["midwest", "“I know you’re busy. Would 3 today work, or is something in the way?”"],
    ["southern-california", "“Quick nudge on the numbers! Is 3 today doable?”"],
    ["capital", "“The numbers are due to the director at 5. I’ll need yours by 3.”"]] },
  { id: "open", ask: "You open a first sales call", keep: "Say what they get before you say who you are.", lines: [
    ["new-york", "“You have twenty minutes. I’ll use five. Here’s what we’d save you.”"],
    ["south", "“Thank you for making time. How long have you been in Atlanta?”"],
    ["texas", "“I want to help you double this business. Let me show you how.”"],
    ["midwest", "“I’d like to understand how you do it today. What’s working?”"],
    ["bay-area", "“Can I just show you? It takes two minutes.”"]] },
  { id: "feedback", ask: "You give someone hard feedback", keep: "Do it alone, soon, and about the work. Say what better looks like.", lines: [
    ["new-york", "“The deck wasn’t good enough. Too long, no answer on page one. Fix that by Friday.”"],
    ["south", "“You know I value you. I need to be honest about yesterday, because I want you to do well.”"],
    ["midwest", "“How do you feel it went? I noticed two things I think we could tighten.”"],
    ["southern-california", "“The energy was great. The one thing I’d change is the opening. Can we work on it together?”"],
    ["northwest", "“I wrote down three notes. Read them, and let’s talk tomorrow.”"]] },
  { id: "no", ask: "They mean no. What you’ll hear", keep: "If there’s no name and no date, treat it as a no and ask once more.", lines: [
    ["new-york", "“Not for us.”"],
    ["south", "“Let me pray on it,” or “We’ll have to see.”"],
    ["midwest", "“That’s interesting.”"],
    ["southern-california", "“This is amazing. Let’s circle back!”"],
    ["capital", "“We’ll take that under advisement.”"]] },
];

/** The work year. */
export const YEAR: { month: string; mood: string; what: string; doThis: string }[] = [
  { month: "January", mood: "Fresh start", what: "New goals, new budgets, kickoff meetings. Many companies hold a yearly sales meeting. Day off: Martin Luther King Jr. Day.", doThis: "Agree your three goals for the year, in writing, before the month ends." },
  { month: "February", mood: "Heads down", what: "Reviews and bonuses are settled in many companies. The Super Bowl is on a Sunday, and Monday’s talk is about the ads. Presidents’ Day is a holiday for some.", doThis: "Watch the last quarter of the game. It’s five minutes of easy talk." },
  { month: "March", mood: "First deadline", what: "The first quarter closes. Sales teams push hard. Offices fill in college basketball brackets. Clocks move forward an hour in most states.", doThis: "Join the bracket pool. Nobody expects you to know the teams." },
  { month: "April", mood: "Taxes and spring break", what: "Income tax returns are usually due in mid-April. Families travel when schools close, on different weeks in different places.", doThis: "Ask your team for their school dates before you plan anything big." },
  { month: "May", mood: "Graduations", what: "College graduations. Memorial Day, the last Monday, opens summer. The day remembers soldiers who died.", doThis: "Say “Have a good long weekend,” not “Happy Memorial Day.”" },
  { month: "June", mood: "Half-time", what: "The half-year closes. Vacations start. Juneteenth on the 19th marks the end of slavery. Summer interns arrive.", doThis: "Send your boss a half-page: what I promised, what I did, what’s next." },
  { month: "July", mood: "Slow", what: "July 4 empties offices for days around it. Decisions wait. It’s a good month for coffee with people who are usually too busy.", doThis: "Book five coffees. Calendars are open." },
  { month: "August", mood: "Slow, then not", what: "The last vacations. Schools start again, as early as the first week in parts of the South. Fall plans get written.", doThis: "Put your idea in the fall plan now. In October it’s too late." },
  { month: "September", mood: "Full speed", what: "After Labor Day, the first Monday, everyone is back. Conferences, launches, and football begin. The third quarter closes.", doThis: "Ask for the big meeting now. This is the best month for it." },
  { month: "October", mood: "Budget season", what: "Next year’s money and people get decided. Halloween on the 31st: many offices dress up a little.", doThis: "Bring your request with a number and a return. Not in December." },
  { month: "November", mood: "Four short weeks", what: "Thanksgiving is the fourth Thursday, and most offices are quiet from Wednesday. Black Friday is huge for retail. Benefits are chosen for next year around now.", doThis: "If someone asks you to Thanksgiving dinner, go. Bring something from home." },
  { month: "December", mood: "Close and disappear", what: "Sales teams close the year. Reviews are written. Holiday parties. Little gets decided after about the 15th.", doThis: "Write your own list of wins before your boss writes your review." },
];

/** Ten industries: what counts there. */
export const INDUSTRIES: { name: string; where: string; counts: string; watch: string; words: string }[] = [
  { name: "Technology", where: "Bay Area, Seattle, Austin, New York, Utah", counts: "What you shipped, and how many people used it. Clear writing. Asking for help early.", watch: "Teams change often and layoffs come fast. Keep your network warm in good times.", words: "Ship, roadmap, PM, on call, stock grant" },
  { name: "Banking & finance", where: "New York, Charlotte, Chicago, Boston, Dallas", counts: "Accuracy, speed, long hours early on. Being right about the number.", watch: "“Vice president” is a middle job in a bank. Ask what level it really is.", words: "Deal, desk, basis points, bonus season, coverage" },
  { name: "Consulting & accounting", where: "Every big city, on the client’s site", counts: "Clear slides, calm clients, hours you can charge. Being asked for by name.", watch: "After a few years you move up or move on. Know the timeline.", words: "Billable, the bench, deliverable, scope, partner" },
  { name: "Health care & pharma", where: "Boston, New Jersey, Philadelphia, Nashville, Raleigh–Durham", counts: "Evidence, patient safety, and rules followed exactly.", watch: "The patient, the doctor and the payer are three different people. Know who you’re selling to.", words: "Payer, provider, FDA, trial, formulary" },
  { name: "Manufacturing & cars", where: "Midwest, the South, Texas", counts: "Safety first, then quality, cost, delivery. Time on the floor, not in the office.", watch: "Some plants have unions, with agreed rules on who does what. Ask before you change a task.", words: "The line, downtime, shift, OEM, tier one" },
  { name: "Retail & consumer brands", where: "Bentonville, Minneapolis, Cincinnati, New York, Seattle", counts: "What sold last week. Knowing the shopper better than the buyer does.", watch: "One big store chain can be half your sales. It will ask for a lower price every year.", words: "Sell-through, shelf, buyer, private label, comps" },
  { name: "Energy", where: "Houston, Denver, Oklahoma City", counts: "Safety, engineering, staying calm when prices fall.", watch: "Good years and bad years follow the oil price. Save in the good ones.", words: "Upstream, rig, barrel, grid, turnaround" },
  { name: "Government & defense", where: "Washington, Northern Virginia, Huntsville, San Diego", counts: "Process, documents, patience, trust.", watch: "Many jobs are open only to some people. Read the requirements before you spend a week applying.", words: "Contract, clearance, RFP, prime, program office" },
  { name: "Construction & property", where: "Texas, Florida, Phoenix, everywhere growing", counts: "Who you know locally. Showing up on site. Finishing on the date.", watch: "The architect, the builder, the owner and the installer all have a say. Find out who picks the product.", words: "GC, sub, spec, change order, punch list" },
  { name: "Universities & research", where: "Boston, Bay Area, Raleigh–Durham, college towns", counts: "Papers, grants, students who speak well of you.", watch: "Relaxed clothes and first names hide a strict ranking. Watch who is called “Doctor.”", words: "Tenure, PI, grant, postdoc, committee" },
];
