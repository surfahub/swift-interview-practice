import fs from "node:fs";
import {validateCards} from "../app.js";
const cards=validateCards(JSON.parse(fs.readFileSync(new URL("../cards.json", import.meta.url),"utf8")));
if(cards.length<18 || cards.some(card=>card.id.startsWith("mock-") || /synthetic ui fixture/i.test(card.originStatus) || !card.sources.length)){
 console.error("Publication check failed: replace all local mock fixtures with at least 18 vetted sourced practice cards.");process.exit(1);
}
console.log("Content integrity check passed:",cards.length,"cards. Human rights and factual review still required before publication.");
