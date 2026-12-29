export function validateCards(input) {
  if (!Array.isArray(input) || input.length === 0) throw new Error("The card deck is empty or invalid.");
  const seen = new Set();
  return input.map(card => {
    if (!card || typeof card !== "object") throw new Error("Invalid card.");
    for (const key of ["id", "topic", "question", "answer", "followUp", "originStatus", "evidenceStatus"]) {
      if (typeof card[key] !== "string" || !card[key].trim()) throw new Error("Every card needs a nonempty " + key + ".");
    }
    if (!/^[a-z0-9][a-z0-9-]*$/i.test(card.id) || seen.has(card.id)) throw new Error("Card IDs must be unique, URL-safe identifiers.");
    seen.add(card.id);
    if (!Array.isArray(card.sources)) throw new Error("Every card needs a sources array.");
    const sources = card.sources.map(source => {
      if (typeof source?.label !== "string" || !source.label.trim() || typeof source.url !== "string") throw new Error("Invalid source.");
      let url;
      try { url = new URL(source.url); } catch { throw new Error("Invalid source URL."); }
      if (url.protocol !== "https:" || url.username || url.password) throw new Error("Source links must use HTTPS without credentials.");
      return {label: source.label, url: url.href};
    });
    return {...card, sources};
  });
}
export function filterCards(cards, {search="", topic="", study=""} = {}, marks={}) {
  const words = search.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
  return cards.filter(card => {
    const text = [card.topic, card.question, card.answer, card.followUp].join(" ").toLocaleLowerCase();
    const status = Object.hasOwn(marks, card.id) ? marks[card.id] : "";
    return (!topic || card.topic === topic) && (!study || (study === "unmarked" ? !status : status === study)) && words.every(word => text.includes(word));
  });
}
export function sanitizeMarks(value, cards) {
  const result = Object.create(null);
  if (!value || typeof value !== "object" || Array.isArray(value)) return result;
  for (const card of cards) {
    if (Object.hasOwn(value, card.id) && ["known", "review"].includes(value[card.id])) result[card.id] = value[card.id];
  }
  return result;
}
export function selectIndex(cards, id) {
  return Math.max(0, cards.findIndex(card => card.id === id));
}
export function readCardID(hash) {
  try { return new URLSearchParams(hash.startsWith("#") ? hash.slice(1) : hash).get("card"); } catch { return null; }
}

if (typeof document !== "undefined") {
  const el = id => document.getElementById(id);
  const storageKey = "interview-practice-marks-v1";
  const markLabel = value => value === "known" ? "Comfortable" : value === "review" ? "Needs review" : "Not marked";
  let cards = [], visible = [], marks = Object.create(null), index = 0, mode = "practice", revealed = false, busy = true;
  function label(id, value) { el(id).textContent = value; }
  function setHash(id) {
    const url = new URL(location.href);
    url.hash = id ? new URLSearchParams({card:id}).toString() : "";
    if (url.href !== location.href) history.replaceState(null, "", url);
  }
  function announce(text) { label("announcement", text); }
  function persist() {
    try { localStorage.setItem(storageKey, JSON.stringify(marks)); }
    catch { announce("Browser storage unavailable. Marks apply to this session only."); }
  }
  function progress() {
    const known = cards.filter(card => marks[card.id] === "known").length;
    label("total", cards.length);
    label("progress-label", known + " of " + cards.length + " comfortable");
    el("progress-bar").style.width = (cards.length ? known / cards.length * 100 : 0) + "%";
    el("reset-progress").disabled = Object.keys(marks).length === 0;
  }
  function renderAnswer() {
    el("answer-panel").hidden = !revealed;
    el("recall-hint").hidden = revealed;
    el("reveal").setAttribute("aria-expanded", String(revealed));
    label("reveal", revealed ? "Hide answer ↑" : "Reveal answer ↘");
  }
  function clearAnswer() { revealed = false; renderAnswer(); }
  function renderCard(focusPrompt = false) {
    const card = visible[index];
    if (!card) return;
    label("card-topic", card.topic);
    label("card-mark", markLabel(marks[card.id]));
    label("question", card.question);
    label("answer", card.answer);
    label("follow-up", card.followUp);
    label("origin", card.originStatus);
    label("evidence", card.evidenceStatus);
    el("sources").replaceChildren();
    if (!card.sources.length) {
      const li = document.createElement("li"); li.textContent = "No source (preview fixture)."; el("sources").append(li);
    }
    for (const source of card.sources) {
      const li = document.createElement("li"), link = document.createElement("a");
      link.href = source.url; link.textContent = source.label; link.target = "_blank"; link.rel = "noopener noreferrer";
      li.append(link); el("sources").append(li);
    }
    el("mark-review").setAttribute("aria-pressed", String(marks[card.id] === "review"));
    el("mark-known").setAttribute("aria-pressed", String(marks[card.id] === "known"));
    el("mark-clear").disabled = !marks[card.id];
    el("previous").disabled = index === 0;
    el("next").disabled = index === visible.length - 1;
    label("position", "Card " + (index + 1) + " of " + visible.length);
    if (mode === "practice") setHash(card.id);
    if (focusPrompt) el("question").focus({preventScroll:true});
  }
  function renderBrowse() {
    el("browse-list").replaceChildren();
    for (const card of visible) {
      const li = document.createElement("li"), button = document.createElement("button"), meta = document.createElement("span"), topic = document.createElement("span"), status = document.createElement("span"), question = document.createElement("span");
      meta.className = "sub"; topic.textContent = card.topic; status.textContent = markLabel(marks[card.id]);
      meta.append(topic,status); question.className = "question"; question.textContent = card.question;
      button.append(meta,question); button.type="button";
      button.addEventListener("click", () => { index = selectIndex(visible,card.id); setMode("practice", true); });
      li.append(button); el("browse-list").append(li);
    }
    label("position", visible.length + " matching cards");
  }
  function render(focusPrompt=false) {
    progress();
    label("match-count", visible.length);
    el("practice-mode").setAttribute("aria-pressed", String(mode==="practice"));
    el("browse-mode").setAttribute("aria-pressed", String(mode==="browse"));
    el("load-status").hidden = visible.length !== 0;
    el("practice-panel").hidden = !visible.length || mode !== "practice";
    el("browse-panel").hidden = !visible.length || mode !== "browse";
    if (!visible.length) { label("load-status","No matching cards. Change or clear your filters."); label("position","0 matching cards"); setHash(null); return; }
    if (mode==="practice") renderCard(focusPrompt); else renderBrowse();
  }
  function applyFilters(preservedID = visible[index]?.id) {
    visible = filterCards(cards,{search:el("search").value,topic:el("topic").value,study:el("study-filter").value},marks);
    index = selectIndex(visible,preservedID);
    clearAnswer(); render();
  }
  function setMode(value, focusPrompt=false) {
    mode = value; clearAnswer(); render(focusPrompt);
  }
  function navigate(delta) {
    if (busy || mode !== "practice") return;
    const next = index+delta;
    if (next < 0 || next >= visible.length) return;
    index = next; clearAnswer(); render(true);
  }
  function setMark(value) {
    const card = visible[index]; if (!card || !revealed) return;
    if (value) marks[card.id] = value; else delete marks[card.id];
    persist();
    const filtered = filterCards(cards,{search:el("search").value,topic:el("topic").value,study:el("study-filter").value},marks);
    if (!filtered.some(item => item.id === card.id)) { applyFilters(card.id); announce("Card marked. Filters updated."); return; }
    visible = filtered; index = selectIndex(visible,card.id); render(); announce(markLabel(value));
  }
  function toggleReveal() {
    if (busy || !visible.length || mode !== "practice") return;
    revealed = !revealed; renderAnswer(); announce(revealed ? "Answer revealed." : "Answer hidden.");
  }
  function resetFilters() {
    el("search").value=""; el("topic").value=""; el("study-filter").value=""; applyFilters();
  }
  async function start() {
    try {
      const response = await fetch("./cards.json", {cache:"no-cache"});
      if (!response.ok) throw new Error("Could not load cards.");
      cards = validateCards(await response.json());
      try { marks = sanitizeMarks(JSON.parse(localStorage.getItem(storageKey)||"{}"),cards); } catch { marks=Object.create(null); }
      for (const topic of [...new Set(cards.map(card=>card.topic))].sort((a,b)=>a.localeCompare(b))) {
        const option=document.createElement("option"); option.value=topic; option.textContent=topic; el("topic").append(option);
      }
      const requested = readCardID(location.hash);
      visible=cards; index=selectIndex(visible,requested);
      el("draft-notice").hidden=!cards.some(card=>card.id.startsWith("mock-") || /synthetic ui fixture/i.test(card.originStatus));
      el("search").addEventListener("input",()=>applyFilters());
      el("topic").addEventListener("change",()=>applyFilters());
      el("study-filter").addEventListener("change",()=>applyFilters());
      el("clear-filters").addEventListener("click",resetFilters);
      el("practice-mode").addEventListener("click",()=>setMode("practice"));
      el("browse-mode").addEventListener("click",()=>setMode("browse"));
      el("previous").addEventListener("click",()=>navigate(-1));
      el("next").addEventListener("click",()=>navigate(1));
      el("reveal").addEventListener("click",toggleReveal);
      el("mark-review").addEventListener("click",()=>setMark("review"));
      el("mark-known").addEventListener("click",()=>setMark("known"));
      el("mark-clear").addEventListener("click",()=>setMark(""));
      el("reset-progress").addEventListener("click",()=>{ marks=Object.create(null);persist();applyFilters();announce("Local marks cleared."); });
      window.addEventListener("hashchange",()=>{
        const requested=readCardID(location.hash);
        if (!requested || !cards.some(card=>card.id===requested)) return;
        el("search").value="";el("topic").value="";el("study-filter").value="";
        visible=cards;index=selectIndex(visible,requested);setMode("practice");
      });
      document.addEventListener("keydown", ev=>{
        if (busy || mode!=="practice" || ev.altKey || ev.ctrlKey || ev.metaKey || ev.repeat) return;
        if (!(ev.target instanceof HTMLElement) || ev.target.closest("button, a, input, select, textarea, [contenteditable]")) return;
        if (ev.key==="ArrowLeft"){ev.preventDefault();navigate(-1);}
        else if(ev.key==="ArrowRight"){ev.preventDefault();navigate(1);}
        else if(ev.code==="Space"){ev.preventDefault();toggleReveal();}
      });
      busy=false; render();
    } catch (error) {
      label("load-status","Could not load this practice deck. Serve the folder over HTTP and check that cards.json is valid.");
      el("load-status").hidden=false; label("position","Unavailable");
      label("progress-label","Deck unavailable");
      for (const id of ["search","topic","study-filter","clear-filters","practice-mode","browse-mode","reset-progress"]) el(id).disabled=true;
      console.error("Practice deck could not load:",error.message);
    }
  }
  start();
}
