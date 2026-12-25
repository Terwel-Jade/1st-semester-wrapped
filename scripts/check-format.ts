/** Self-check for splitFact: npx tsx scripts/check-format.ts */
import assert from "node:assert/strict";
import { splitFact } from "../src/utils/format";

const check = (text: string, value: string, unit?: string, note?: string) =>
  assert.deepEqual(splitFact(text), { value, unit, note }, text);

check("14678", "14,678");
check("-7", "-7");
check("99+", "99+");
check("1:08", "1:08");
check("3.14159E+39", "3.14159E+39");
check("7 days", "7", "days");
check("> 1 hour", "> 1", "hour");
check("1 (ibalik niyo na)", "1", undefined, "ibalik niyo na");
check("Sound Status: Kakayanin pa! (bawi next sem...)", "Sound Status: Kakayanin pa!", undefined, "bawi next sem...");
check("Forty-two minutes, including the snack break.", "Forty-two minutes, including the snack break.");
console.log("splitFact ok");
