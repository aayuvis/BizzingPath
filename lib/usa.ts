/**
 * OWNER REVIEW: Understand the US. How business runs here, and what work feels like in twelve
 * parts of the country. Written for the app, not taken from the lessons. Regions describe what
 * is common, never what a person is: say "often" and "many", never "they are".
 * Shapes: US Census boundaries (us-atlas), grouped by region in lib/usa-map.json.
 * Anything with a number or a study behind it has its source in SOURCES.
 */
export interface Region {
  id: string;
  name: string;
  /** Three or four words for the feel of it. */
  feel: string;
  work: string;
  /** [name, x, y, what to know]. x,y on the map's 975×610 grid. */
  cities: [string, number, number, string][];
  expect: string[];
  avoid: string[];
  fitIn: string[];
  hear: { line: string; means: string };
}

export const REGIONS: Region[] = [
  {
    id: "new-york", name: "New York & New Jersey", feel: "Fast, blunt, to the point",
    work: "Finance, media, law, fashion, advertising. New Jersey adds pharma.",
    cities: [["New York", 870, 216, "Finance and media set the pace. Walk fast, talk fast, be early."]],
    expect: ["Short emails, quick answers, little warm-up.", "People talk over each other. A classic study of a dinner table found New Yorkers often do it to show interest, not to shut you down.", "Blunt words about your work. They’re rarely about you."],
    avoid: ["A long introduction. You’ll lose the room.", "Waiting for silence before you speak.", "Reading speed as anger."],
    fitIn: ["Open with your point, then one reason.", "Jump in. Nobody minds.", "Have an opinion about food, and defend it."],
    hear: { line: "“What’s the bottom line?”", means: "Skip the background. Tell me the answer." },
  },
  {
    id: "new-england", name: "New England", feel: "Reserved, sharp, well-read",
    work: "Biotech and life sciences, universities, hospitals, insurance, money management.",
    cities: [["Boston", 909, 167, "One of the world’s big biotech clusters. Many colleagues have PhDs."], ["Hartford", 886, 187, "Insurance country. Steadier and more formal."]],
    expect: ["Cool at first, loyal later. A quiet start isn’t dislike.", "Hard questions about your facts.", "Many schools and degrees in the room, mentioned lightly."],
    avoid: ["Overselling. Claims without data fall flat.", "Taking distance as rejection.", "Praising New York sports teams on day one."],
    fitIn: ["Bring the evidence, and know where it’s weak.", "Join something that repeats: a run, a class, a volunteer day.", "Learn who the Red Sox and the Celtics are."],
    hear: { line: "“Wicked smart”", means: "Very smart. It’s a real compliment." },
  },
  {
    id: "capital", name: "Washington & Mid-Atlantic", feel: "Formal, careful, connected",
    work: "Government, defense contractors, consulting, health care, universities.",
    cities: [["Washington", 827, 267, "Who you work for is often the first question."], ["Philadelphia", 854, 237, "Pharma, hospitals, universities. More direct than Washington."], ["Pittsburgh", 771, 242, "Steel became robotics, health care and AI. Friendly and practical."]],
    expect: ["More suits, more titles, more rules than on the West Coast.", "“What do you do?” within a minute. It’s how people place you.", "Slow yeses. Many people have to approve."],
    avoid: ["Party politics at work, even when others start.", "Skipping the approval steps to save time.", "Dressing down for a first meeting."],
    fitIn: ["Have one clear line on what you do.", "Write things down. Decisions live on paper here.", "Meet people over coffee. The network does a lot of the work."],
    hear: { line: "“Inside the Beltway”", means: "What only Washington people care about." },
  },
  {
    id: "south", name: "The South", feel: "Warm, polite, relationship first",
    work: "Banking, health care, logistics, cars, retail, research.",
    cities: [["Atlanta", 715, 405, "Big headquarters, film, logistics. The South’s business capital."], ["Charlotte", 775, 362, "One of the largest banking centers after New York."], ["Raleigh–Durham", 813, 343, "The Research Triangle: life sciences and tech. Many newcomers."], ["Nashville", 665, 355, "Health care runs this city, not just music."], ["Bentonville", 530, 358, "Walmart’s home. Suppliers move here to be close."]],
    expect: ["A real chat before business. It’s part of the meeting.", "“Sir” and “ma’am” said as plain good manners.", "Church and family come up easily. You can listen without sharing yours.", "Social rules that count for more. One national study found the strongest norms in the South."],
    avoid: ["Rushing to the agenda.", "Correcting someone in front of others.", "Hearing slow speech as slow thinking."],
    fitIn: ["Ask about their family or their weekend, and remember the answer.", "Accept the coffee, the lunch, the invitation.", "Say please and thank you more than feels needed."],
    hear: { line: "“Bless your heart”", means: "Sometimes real sympathy. Sometimes “that was foolish.” Listen to the tone." },
  },
  {
    id: "florida", name: "Florida", feel: "Social, international, sunny",
    work: "Trade with Latin America, tourism, health care, property, finance.",
    cities: [["Miami", 823, 573, "Over a thousand multinationals run Latin America from here. Spanish is a business language."], ["Orlando", 789, 515, "Tourism, simulation and health care."], ["Tampa", 769, 531, "Finance and service centers. Calmer than Miami."]],
    expect: ["In Miami: warm greetings, late dinners, business built on friendship.", "Sharp dressing in Miami, relaxed in the rest of the state.", "Many people from somewhere else, so newcomers are normal."],
    avoid: ["Treating Miami and northern Florida as one place.", "Being cold on a first meeting.", "Assuming everyone who speaks Spanish shares one culture."],
    fitIn: ["Learn ten words of Spanish for Miami.", "Say yes to the dinner.", "Have a storm plan. Hurricane season is June to November."],
    hear: { line: "“Are you a snowbird?”", means: "Do you only live here in winter?" },
  },
  {
    id: "texas", name: "Texas & the Gulf", feel: "Big, friendly, confident",
    work: "Energy, tech, health care, logistics, many headquarters.",
    cities: [["Houston", 510, 509, "Energy, a huge medical center, one of the most diverse US cities."], ["Dallas", 483, 440, "Headquarters, finance, polished dress."], ["Austin", 464, 497, "Tech and startups. Closer to California in style."]],
    expect: ["A handshake, a smile, and big goals said out loud.", "Pride in the state. It’s the second-largest state economy, and people know it.", "Trust in people who do what they said."],
    avoid: ["Jokes about Texas.", "Sounding small. “We might try” reads as doubt.", "Guns and politics as small talk."],
    fitIn: ["Think bigger in your proposal, then show the numbers.", "Go to the barbecue or the high-school football game.", "Say “y’all” if it feels natural. If not, don’t."],
    hear: { line: "“All hat, no cattle”", means: "Big talk, nothing behind it." },
  },
  {
    id: "midwest", name: "The Midwest", feel: "Humble, steady, very polite",
    work: "Manufacturing, cars, food, farming, medical devices, insurance, retail.",
    cities: [["Chicago", 638, 226, "Big-city pace, Midwest manners. Many headquarters."], ["Detroit", 713, 207, "Cars, and the suppliers around them."], ["Minneapolis", 542, 161, "Medical devices, retail, food. Famously polite."], ["Columbus", 721, 261, "Insurance, retail, and a favorite US test market."]],
    expect: ["Friendly people who may not say they disagree. A yes can mean no.", "Modesty. Good work is noticed, showing off is noticed more.", "People who arrive on time and stay for years."],
    avoid: ["Bragging, even about true things.", "Taking “that’s interesting” as a yes.", "Pushing hard in front of a group."],
    fitIn: ["Ask privately: “What would worry you about this?”", "Praise the team first, then your part.", "Help shovel, carry, move. Small help is remembered."],
    hear: { line: "“That’s different.”", means: "Often: I don’t like it, and I’m too polite to say so." },
  },
  {
    id: "mountain", name: "Mountain States", feel: "Outdoorsy, practical, balanced",
    work: "Aerospace, software, energy, tourism.",
    cities: [["Denver", 343, 274, "Aerospace, telecom, energy. Friday afternoons empty out in ski season."], ["Salt Lake City", 229, 235, "“Silicon Slopes”: software south of the city. Family first."]],
    expect: ["Casual clothes, serious work.", "Life outside work is guarded, and talked about.", "In Utah, many colleagues don’t drink alcohol or coffee, for faith or habit."],
    avoid: ["Booking a late Friday meeting.", "Making drinks the only way to socialize.", "Showing off money or titles."],
    fitIn: ["Have one outdoor thing you’ve tried. A short walk counts.", "Offer lunch, not only drinks.", "Keep your word on small things."],
    hear: { line: "“Fourteener”", means: "A mountain over 14,000 feet. Expect to be asked if you’ve climbed one." },
  },
  {
    id: "southwest", name: "The Southwest", feel: "Easygoing, growing, sunny",
    work: "Chips, aerospace and defense, customer centers, hotels, building.",
    cities: [["Phoenix", 197, 400, "TSMC and Intel are building chips here. Teams from Taiwan and the US work side by side."], ["Las Vegas", 153, 328, "Hotels, events, trade shows. It’s a working city off the main street."]],
    expect: ["Many newcomers, so few closed circles.", "Early starts in summer, because of the heat.", "Relaxed manners, with Mexican and Native American roots all around."],
    avoid: ["Judging a business by its casual look.", "Outdoor plans on a July afternoon.", "Guessing where someone is from. Many families were here before the border."],
    fitIn: ["Be the one who invites. Others are new too.", "Offer water. It’s good manners here.", "Ask what brought people here."],
    hear: { line: "“It’s a dry heat.”", means: "A joke, said when it’s far too hot." },
  },
  {
    id: "southern-california", name: "Southern California", feel: "Relaxed, positive, indirect",
    work: "Film, aerospace, health care, biotech, design, trade through the ports.",
    cities: [["Los Angeles", 87, 363, "Entertainment, trade, design. Who you know opens doors."], ["Orange County", 92, 373, "Medical devices, property, consumer brands. More polished, more suburban."], ["San Diego", 100, 397, "Biotech and the Navy. The calmest of the three."]],
    expect: ["Smiles and praise early. The criticism comes softly, if at all.", "“Let’s get together” as a kind goodbye, not a plan.", "Clear limits around evenings and weekends.", "Traffic as a reason for almost anything."],
    avoid: ["Saying no with no cushion.", "Pushing for overtime as if it were normal.", "Reading casual clothes as low standards."],
    fitIn: ["Say what you like first, then what you’d change.", "Ask for a date and an owner. Soft words can hide a no.", "Keep looks neat. Casual here is still planned."],
    hear: { line: "“Totally, let’s do it.”", means: "Maybe. It’s real once it’s on the calendar." },
  },
  {
    id: "bay-area", name: "San Francisco Bay Area", feel: "Informal, ambitious, idea-driven",
    work: "Software, AI, venture capital, biotech.",
    cities: [["San Francisco", 35, 262, "AI and startups."], ["San Jose", 41, 274, "Silicon Valley: chips, big tech, and a large Asian workforce."]],
    expect: ["Hoodies in rooms where millions move.", "“How big could this get?” before “Will it work?”", "People changing jobs often, with no shame in it.", "Many leaders born outside the US."],
    avoid: ["A suit, unless you’re a banker or a lawyer.", "Leading with your title.", "Hiding a failure. Say what you learned."],
    fitIn: ["Show something that works, even if it’s rough.", "Ask for help directly. A short, clear email often gets a reply.", "Give help first, with no invoice."],
    hear: { line: "“I’d push back on that.”", means: "I disagree. Give me your reasons." },
  },
  {
    id: "northwest", name: "Pacific Northwest", feel: "Quiet, thoughtful, private",
    work: "Cloud and software, aircraft, retail, sportswear, forestry.",
    cities: [["Seattle", 98, 46, "Amazon, Microsoft nearby, aircraft. Writing matters as much as talking."], ["Portland", 79, 90, "Sportswear, chips, small makers."]],
    expect: ["Polite people who are slow to invite you home. Locals call it the “Seattle Freeze.”", "Long written documents read in silence at some companies.", "Strong feelings about nature and the environment."],
    avoid: ["Loud selling.", "Taking distance personally.", "Honking. Really."],
    fitIn: ["Write clearly. It’s how you’ll be judged.", "Invite someone to one specific thing on one specific day.", "Buy a rain jacket, not an umbrella."],
    hear: { line: "“We should hang out sometime.”", means: "Friendly, but nothing yet. Offer a day." },
  },
];

export interface Basic { title: string; body: string; doThis: string }

/** How business runs here. */
export const BASICS: Basic[] = [
  { title: "Fifty markets, not one", body: "California alone makes about 14% of the US economy. States differ in taxes, rules, wages and taste. What sells in Dallas can fail in Boston.", doThis: "Ask “Which states?” before you ask “How big?”" },
  { title: "Your home playbook may not work", body: "Buyers, prices, sellers and stores are different here. People resist “back home we do it this way,” even when it’s right.", doThis: "Meet three customers before you suggest a change." },
  { title: "The year runs in quarters", body: "Q1, Q2, Q3, Q4. Budgets, targets and moods follow them. Money loosens or freezes near the end of a quarter. Not every company’s year starts in January.", doThis: "Find out when your company’s year ends. Ask for budget before it’s set." },
  { title: "Some weeks are dead", body: "Little gets decided in Thanksgiving week, late December, or the week of July 4. Summer Fridays are often short.", doThis: "Get your yes before mid-November, or plan for January." },
  { title: "Four clocks", body: "When it’s 9 in New York it’s 6 in Los Angeles. The mainland has four main time zones: Eastern, Central, Mountain, Pacific.", doThis: "Always write the zone: “2 pm ET / 11 am PT.”" },
  { title: "Numbers read differently", body: "5/6 is May 6, not 5 June. $1.2M is 1.2 million. Miles, pounds, Fahrenheit. No lakh, no crore, and a comma every three digits.", doThis: "Write “May 6” in words. Nobody misreads it." },
  { title: "Everybody sells", body: "Engineers sell, finance sells, you sell. People expect to hear what it does for the business, in money or time.", doThis: "Finish this line: “This saves us ___ a year.”" },
  { title: "Someone stands between you and the buyer", body: "Many products reach customers through distributors, sales reps or big store chains. Each one needs a reason to push yours. Many are paid on commission.", doThis: "Draw the chain from your company to the final buyer. Ask who earns what." },
  { title: "The contract comes early", body: "Lawyers and NDAs at the start are routine. It isn’t distrust. What was said in the room counts less than what was written after.", doThis: "Send a short “here’s what we agreed” email the same day." },
  { title: "The price isn’t the price", body: "Sales tax is usually added at the till. In restaurants, a tip of about 18 to 20% is expected. For a client lunch, the one who invites pays.", doThis: "Inviting a client? Take the check without a show." },
  { title: "Time off is a benefit, not a right", body: "Federal law doesn’t require paid vacation. Your employer decides, and some states add rules. The private-sector average is about 11 days after one year.", doThis: "Ask about vacation days before you sign. They can sometimes be negotiated." },
  { title: "Learn eight money words", body: "Top line: sales. Bottom line: profit. Margin: what’s left per sale. Run rate: this pace for a full year. Headcount: people. Burn: cash spent. ROI: what we get back. EBITDA: profit before interest, tax and write-downs.", doThis: "Use one of them in your next update." },
];

export const SOURCES: { claim: string; label: string; url: string }[] = [
  { claim: "Three personality regions, over a million people", label: "Rentfrow and colleagues, 2013", url: "https://www.apa.org/news/press/releases/2013/10/regions-personalities" },
  { claim: "How strong social rules are, state by state", label: "Harrington and Gelfand, 2014", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC4050535" },
  { claim: "New Yorkers and talking over each other", label: "Deborah Tannen, 1981", url: "https://openlab.bmcc.cuny.edu/lin100b05w/wp-content/uploads/sites/3689/2024/04/New-York-Jewish-Conversational-Style.pdf" },
  { claim: "Midwest politeness at work", label: "University of Wisconsin–Green Bay", url: "https://uwgb.edu/sbdc/articles/culture-human-behavior" },
  { claim: "State economies", label: "US Bureau of Economic Analysis", url: "https://www.bea.gov/data/gdp/gdp-state/" },
  { claim: "Vacation days", label: "US Bureau of Labor Statistics", url: "https://www.bls.gov/charts/employee-benefits/paid-leave-sick-vacation-days-by-service-requirement.htm" },
  { claim: "No federal rule on paid vacation", label: "US Department of Labor", url: "https://www.dol.gov/general/topic/workhours/vacation_leave" },
  { claim: "Miami and Latin America", label: "Miami-Dade Beacon Council", url: "https://www.beaconcouncil.com/" },
  { claim: "Nashville and health care", label: "Nashville Health Care Council", url: "https://healthcarecouncil.com/" },
];
