/* مطابقة كلمات النص مع بنك الكلمات: تعرف الكلمة بصيغها (الجمع، الماضي، -ing، الأفعال الشاذة) والعبارات المركبة.
   يستخدمها التطبيق وسكربت scripts/check-articles.mjs لحساب تغطية المقالات لكلمات التطبيق. */
(function (root) {
  "use strict";
  const IRREG_RAW = "be:am,is,are,was,were,been,being|have:has,had,having|do:does,did,done,doing|say:says,said|go:goes,went,gone|" +
    "make:made|know:knew,known|take:took,taken|see:saw,seen|get:got,gotten|come:came|think:thought|find:found|give:gave,given|" +
    "tell:told|become:became|feel:felt|bring:brought|begin:began,begun|keep:kept|hold:held|write:wrote,written|" +
    "stand:stood|hear:heard|mean:meant|meet:met|run:ran,running|pay:paid|sit:sat,sitting|speak:spoke,spoken|lead:led|" +
    "grow:grew,grown|lose:lost|fall:fell,fallen|send:sent|build:built|understand:understood|draw:drew,drawn|break:broke,broken|" +
    "spend:spent|rise:rose,risen|drive:drove,driven|buy:bought|wear:wore,worn|choose:chose,chosen|seek:sought|throw:threw,thrown|" +
    "catch:caught|deal:dealt|win:won,winning|forget:forgot,forgotten|teach:taught|sell:sold|fight:fought|hide:hid,hidden|" +
    "show:shown|child:children|person:people|man:men|woman:women|foot:feet|tooth:teeth|mouse:mice|" +
    "analysis:analyses|basis:bases|crisis:crises|criterion:criteria|" +
    "phenomenon:phenomena|index:indices|matrix:matrices|vertex:vertices|bad:worse,worst|lie:lying|lay:laid|" +
    "read:read|set:set,setting|put:put,putting|cut:cut,cutting|let:let,letting|shut:shut,shutting|hit:hit,hitting|" +
    "cost:cost|quit:quit,quitting|split:split,splitting|spread:spread|upset:upset|bet:bet|burst:burst|" +
    "stop:stopped,stopping|plan:planned,planning|drop:dropped,dropping|ship:shipped,shipping|map:mapped,mapping|" +
    "log:logged,logging|tag:tagged,tagging|chat:chatted,chatting|swap:swapped,swapping|scan:scanned,scanning|" +
    "submit:submitted,submitting|commit:committed,committing|permit:permitted|admit:admitted|refer:referred,referring|" +
    "occur:occurred,occurring|prefer:preferred|begin:beginning|get:getting|forget:forgetting|swim:swam,swum|" +
    "sing:sang,sung|ring:rang,rung|drink:drank,drunk|eat:ate,eaten|fly:flew,flown,flies|wake:woke,woken|" +
    "shake:shook,shaken|bite:bit,bitten|hang:hung|dig:dug|stick:stuck|strike:struck|swing:swung|feed:fed|" +
    "bleed:bled|breed:bred|flee:fled|sleep:slept|sweep:swept|weep:wept|creep:crept|lend:lent|bend:bent|" +
    "shoot:shot|slide:slid|ride:rode,ridden|arise:arose,arisen|" +
    "freeze:froze,frozen|steal:stole,stolen|tear:tore,torn|bear:bore,borne|swear:swore,sworn|undo:undid,undone|" +
    "overcome:overcame|withdraw:withdrew,withdrawn|forbid:forbade,forbidden|mistake:mistook,mistaken|" +
    "override:overrode,overridden|rewrite:rewrote,rewritten|rebuild:rebuilt|overwrite:overwrote,overwritten|" +
    "download:downloaded|upload:uploaded|seek:seeking|lie:lied";
  const IRREG = {}; const FORMS = {};
  IRREG_RAW.split("|").forEach((e) => {
    const [base, list] = e.split(":");
    list.split(",").forEach((f) => { if (!IRREG[f]) IRREG[f] = base; (FORMS[base] = FORMS[base] || []).push(f); });
  });

  function candidates(w) {
    const c = [w];
    const add = (x) => { if (x && x.length > 1 && !c.includes(x)) c.push(x); };
    if (IRREG[w]) add(IRREG[w]);
    if (w.endsWith("'s") || w.endsWith("’s")) add(w.slice(0, -2));
    if (w.endsWith("s'")) add(w.slice(0, -1));
    if (w.endsWith("ies")) add(w.slice(0, -3) + "y");
    if (w.endsWith("es")) add(w.slice(0, -2));
    if (w.endsWith("s") && !w.endsWith("ss")) add(w.slice(0, -1));
    if (w.endsWith("ves")) { add(w.slice(0, -3) + "f"); add(w.slice(0, -3) + "fe"); }
    if (w.endsWith("ied")) add(w.slice(0, -3) + "y");
    if (w.endsWith("ed")) { const b = w.slice(0, -2); add(b); add(w.slice(0, -1)); if (/(.)\1$/.test(b)) add(b.slice(0, -1)); }
    if (w.endsWith("ing")) { const b = w.slice(0, -3); add(b); add(b + "e"); if (/(.)\1$/.test(b)) add(b.slice(0, -1)); if (b.endsWith("y")) add(b.slice(0, -1) + "ie"); }
    /* لا نحذف -er لأن "player" ليست "play" و"worker" ليست "work" في المعنى */
    if (w.endsWith("ily")) add(w.slice(0, -3) + "y");
    if (w.endsWith("ly")) add(w.slice(0, -2));
    return c;
  }

  const WORD_RE = /[A-Za-z][A-Za-z'’-]*[A-Za-z]|[A-Za-z]/g;
  const reEsc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

  /* يبني فهرساً من قائمة الكلمات [{en,...}] */
  function buildIndex(words) {
    const byKey = {}; const phrases = [];
    words.forEach((w) => {
      const k = String(w.en).toLowerCase().trim();
      if (!k) return;
      byKey[k] = w;
      if (/\s/.test(k)) {
        const parts = k.split(/\s+/);
        const first = parts[0];
        const firstForms = [reEsc(first) + "(?:s|es|ed|d|ing)?"].concat((FORMS[first] || []).map(reEsc));
        const rest = parts.slice(1).map((p, i, arr) => (i === arr.length - 1 && /^[a-z]+y$/.test(p) ? reEsc(p.slice(0, -1)) + "(?:y|ies)" : reEsc(p) + (i === arr.length - 1 && /^[a-z]+$/.test(p) ? "(?:s|es)?" : ""))).join("\\s+");
        const pat = "(?:" + firstForms.join("|") + ")\\s+" + rest;
        phrases.push({ key: k, re: new RegExp("(?<![A-Za-z])" + pat + "(?![A-Za-z0-9])", "gi") });
      } else if (/[^a-z'-]/.test(k)) {
        /* رموز مثل IPv4 و i.e. و CI/CD و Q&A تُطابق كما هي */
        phrases.push({ key: k, re: new RegExp("(?<![A-Za-z0-9])" + reEsc(k) + (/[a-z0-9]$/.test(k) ? "s?" : "") + "(?![A-Za-z0-9])", "gi") });
      }
    });
    phrases.sort((a, b) => b.key.length - a.key.length);
    /* كلمات البنك الموجودة داخل عبارة أطول: "according" داخل "according to"، و"editor" داخل "text editor" */
    const sub = {};
    const keys = Object.keys(byKey);
    phrases.forEach((p) => {
      if (!/\s/.test(p.key)) return;
      const padded = " " + p.key + " ";
      sub[p.key] = keys.filter((k) => k !== p.key && padded.includes(" " + k + " "));
    });
    return { byKey, phrases, sub };
  }

  /* أصل كلمة مفردة كما في البنك، أو null */
  function keyOf(token, idx) {
    const w = String(token).toLowerCase().replace(/’/g, "'").replace(/^[^a-z]+|[^a-z']+$/g, "");
    if (!w) return null;
    for (const c of candidates(w)) if (idx.byKey[c] && !/\s/.test(c)) return c;
    if (w.includes("-")) { /* كلمات بشرطة غير موجودة كما هي */ return null; }
    return null;
  }

  /* يمسح النص ويعيد مواضع الكلمات المعروفة: [{start,end,key,text}] بدون تداخل، العبارات أولاً */
  function scan(text, idx) {
    const taken = [];
    const hits = [];
    const free = (s, e) => !taken.some(([a, b]) => s < b && e > a);
    idx.phrases.forEach((p) => {
      p.re.lastIndex = 0; let m;
      while ((m = p.re.exec(text))) {
        const s = m.index, e = s + m[0].length;
        if (free(s, e)) { taken.push([s, e]); hits.push({ start: s, end: e, key: p.key, text: m[0] }); }
        if (m[0].length === 0) p.re.lastIndex++;
      }
    });
    WORD_RE.lastIndex = 0; let m;
    while ((m = WORD_RE.exec(text))) {
      const s = m.index, e = s + m[0].length;
      if (!free(s, e)) continue;
      const k = keyOf(m[0], idx);
      if (k) hits.push({ start: s, end: e, key: k, text: m[0] });
    }
    hits.sort((a, b) => a.start - b.start);
    return hits;
  }

  /* كل مفاتيح البنك في النص، ومعها الكلمات التي تقع داخل العبارات */
  function keysIn(hits, idx) {
    const out = new Set();
    hits.forEach((h) => { out.add(h.key); (idx.sub[h.key] || []).forEach((k) => out.add(k)); });
    return out;
  }

  const api = { candidates, buildIndex, keyOf, scan, keysIn, IRREG };
  root.JisrMatch = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
