/** The rehearsals of the lessons, by the room they happen in. A new lesson on the path has to be given one (tests/unit/coach-tab.test.ts). */
export const ROOMS: { name: string; items: string[] }[] = [
  { name: "With your boss", items: ["0.1", "0.3", "1.1", "1.2", "1.3", "1.8", "1.12", "3.5", "3.11", "4.3"] },
  { name: "In a meeting", items: ["0.2", "0.6", "1.4", "1.5", "1.6", "1.10", "3.2", "3.4"] },
  { name: "Pay, promotion, new job", items: ["2.4", "2.5", "2.7", "2.8", "2.9"] },
  { name: "People you don’t know yet", items: ["0.5", "0.7", "0.8", "2.1", "2.2", "2.3", "2.6", "2.10", "4.7"] },
  { name: "With a colleague", items: ["0.4", "0.9", "0.10", "1.7", "1.9", "1.11", "3.6"] },
  { name: "With your team", items: ["3.1", "3.3", "3.7", "3.8", "3.9", "3.12", "3.10"] },
  { name: "At the top", items: ["4.1", "4.2", "4.4", "4.5", "4.6", "4.8", "4.9", "4.10", "4.11", "4.12"] },
];
