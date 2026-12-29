import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {test} from "node:test";

// Small deterministic DOM contract harness, not a web browser or layout test.
// It executes the real app entry against the same element IDs as index.html.
class Element {
  constructor(tag="DIV") { this.tagName=tag;this.textContent="";this.value="";this.hidden=false;this.disabled=false;this.style={};this.children=[];this.attributes={};this.events={};}
  setAttribute(k,v){this.attributes[k]=v;}
  append(...nodes){this.children.push(...nodes);}
  replaceChildren(...nodes){this.children=nodes;}
  addEventListener(name,fn){this.events[name]=fn;}
  fire(name,event={}){this.events[name]?.(event);}
  focus(){}
  closest(){return null;}
}
test("entry-point DOM contract: reveal, next card, filter, browse, study mark, deep link",async()=>{
  const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
  const cards=JSON.parse(readFileSync(new URL("../cards.json",import.meta.url),"utf8"));
  const els=Object.fromEntries([...html.matchAll(/<[^>]*id="([^"]+)"[^>]*>/g)].map(x=>{const e=new Element();e.hidden=/\shidden(?:\s|>)/.test(x[0]);return [x[1],e];}));
  const events={}; const stored=new Map();
  globalThis.document={getElementById:id=>els[id],createElement:tag=>new Element(tag),addEventListener:(name,fn)=>{events[name]=fn;}};
  globalThis.HTMLElement=Element;
  globalThis.window={addEventListener:(name,fn)=>{events[name]=fn;}};
  globalThis.location={href:"https://example.test/project/#card="+cards[0].id,hash:"#card="+cards[0].id};
  globalThis.history={replaceState:(_state,_title,url)=>{location.href=url.href;location.hash=url.hash;}};
  Object.defineProperty(globalThis,"localStorage",{value:{getItem:key=>stored.get(key)||null,setItem:(key,value)=>stored.set(key,value)},configurable:true});
  globalThis.fetch=async url=>{assert.equal(url,"./cards.json");return {ok:true,json:async()=>cards};};
  await import("../app.js?entry-test");
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(els.question.textContent,cards[0].question);
  assert.equal(els["answer-panel"].hidden,true);
  assert.equal(els["draft-notice"].hidden,true);
  els.reveal.fire("click");
  assert.equal(els["answer-panel"].hidden,false);
  assert.equal(els.answer.textContent,cards[0].answer);
  els["mark-review"].fire("click");
  assert.match([...stored.values()][0],/review/);
  els.next.fire("click");
  assert.equal(els.question.textContent,cards[1].question);
  assert.equal(els["answer-panel"].hidden,true);
  els.topic.value=cards[0].topic;els.topic.fire("change");
  assert.equal(els["card-topic"].textContent,cards[0].topic);
  els["browse-mode"].fire("click");
  assert.equal(els["browse-panel"].hidden,false);
  assert.ok(els["browse-list"].children.length>0);
  els["browse-list"].children[0].children[0].fire("click");
  assert.equal(els["practice-panel"].hidden,false);
  assert.equal(els["answer-panel"].hidden,true);
  location.hash="#card="+cards.at(-1).id;events.hashchange();
  assert.equal(els.question.textContent,cards.at(-1).question);
  assert.equal(els["answer-panel"].hidden,true);
  els.search.value="no-such-practice-prompt-zq9";els.search.fire("input");
  assert.equal(els["load-status"].hidden,false);
  els["clear-filters"].fire("click");
  assert.equal(els["practice-panel"].hidden,false);
  els["reset-progress"].fire("click");
  assert.equal([...stored.values()][0],"{}");
});
