/** Self-check for spreadSongs: npx tsx scripts/check-songs.ts */
import assert from "node:assert/strict";
import { spreadSongs } from "../src/utils/buildSlides";

const check = (songs: string, count: number, expected: string) => assert.equal(spreadSongs([...songs], count).join(""), expected);

check("", 5, "");
check("a", 3, "aaa");
check("abc", 9, "aaabbbccc");
check("abc", 7, "aaabbcc");
check("abcde", 3, "abc");
console.log("spreadSongs ok");
