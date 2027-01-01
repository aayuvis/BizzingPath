import { BANK } from "./data";

/** The first ten words of the bank are free for everyone (the owner, 31 Dec 2026): always the same ten. */
export const FREE_WORDS = BANK.words.slice(0, 10);
