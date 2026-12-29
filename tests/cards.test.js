import assert from "node:assert/strict";
import {test} from "node:test";
import fs from "node:fs";
import {validateCards, filterCards, sanitizeMarks, selectIndex, readCardID} from "../app.js";
const cards=validateCards(JSON.parse(fs.readFileSync(new URL("../cards.json",import.meta.url),"utf8")));
test("deck IDs are unique and schema valid",()=>{assert.equal(new Set(cards.map(x=>x.id)).size,cards.length);});
test("rejects duplicates and unsafe source URLs",()=>{
  assert.throws(()=>validateCards([cards[0],cards[0]]),/unique/);
  for(const url of ["javascript:alert(1)","http://example.com","https://a:b@example.com"])assert.throws(()=>validateCards([{...cards[0],sources:[{label:"bad",url}]}]),/HTTPS/);
});
test("search uses words across card text; topic and mark filters compose",()=>{
  const example=cards[0], second={...example,id:"alternate",topic:"Other",question:"Rare phrase",answer:"Specific content"};
  const deck=[example,second];
  assert.deepEqual(filterCards(deck,{search:"rare specific",topic:"Other"}).map(c=>c.id),["alternate"]);
  assert.deepEqual(filterCards(deck,{study:"review"},{alternate:"review"}).map(c=>c.id),["alternate"]);
  assert.equal(filterCards(deck,{study:"unmarked"},{alternate:"review"}).length,1);
});
test("study marks reject malformed and unknown data",()=>{
  const result=sanitizeMarks({[cards[0].id]:"known",unknown:"review",[cards.at(-1).id]:"invalid"},cards);
  if(cards.length>1)assert.equal(result[cards[0].id],"known");
  assert.equal(result.unknown,undefined);
  assert.equal(Object.getPrototypeOf(result),null);
});
test("deep link selection uses stable IDs; fallback is first card",()=>{
  const id=cards.at(-1).id; assert.equal(readCardID("#card="+encodeURIComponent(id)),id);
  assert.equal(selectIndex(cards,id),cards.length-1); assert.equal(selectIndex(cards,"missing"),0);
});
