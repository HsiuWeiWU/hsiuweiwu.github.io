// Editing tools for the Claude preview only: covers, pinning and tile shape.
// On GitHub Pages this file does nothing.
(() => {
  let db = null;
  const css = `
  .cv-btn{position:fixed;right:14px;bottom:14px;z-index:60;background:#171717;color:#efefed;padding:8px 14px;font:500 12.5px Geist,"Noto Sans TC",sans-serif;border-radius:2px}
  .cv-panel{position:fixed;inset:0;z-index:70;background:#efefed;overflow:auto;padding:0 24px 80px;font:12.5px/1.45 Geist,"Noto Sans TC",sans-serif;color:#171717}
  .cv-top{position:sticky;top:0;background:#efefed;padding:16px 0 14px;display:grid;grid-template-columns:1fr auto auto;gap:24px;align-items:center;border-bottom:1px solid #d2d2ce;z-index:2}
  .cv-top h2{font-size:15px;font-weight:500}
  .cv-top p{color:#8b8b88;max-width:70ch}
  .cv-st{min-width:14ch;text-align:right}
  .cv-close{background:#171717;color:#efefed;padding:7px 16px;border-radius:2px}
  .cv-ratio{display:flex;align-items:center;gap:6px;padding:14px 0;border-bottom:1px solid #d2d2ce}
  .cv-ratio span{color:#8b8b88;margin-right:8px}
  .cv-ratio button{padding:4px 10px;border:1px solid #d2d2ce;border-radius:2px}
  .cv-ratio button[aria-pressed=true]{background:#171717;color:#efefed;border-color:#171717}
  .cv-row{display:grid;grid-template-columns:230px 1fr;gap:20px;padding:14px 0;border-bottom:1px solid #d2d2ce}
  .cv-row b{font-weight:500;display:block}
  .cv-row .sub{color:#8b8b88}
  .cv-acts{display:flex;gap:6px;margin-top:8px;flex-wrap:wrap}
  .cv-acts button{padding:3px 9px;border:1px solid #d2d2ce;border-radius:2px;color:#171717}
  .cv-acts button[aria-pressed=true]{background:#171717;color:#efefed;border-color:#171717}
  .cv-acts .cv-reset{border:0;color:#8b8b88;text-decoration:underline;text-underline-offset:2px;padding:3px 0}
  .cv-thumbs{display:flex;flex-wrap:wrap;gap:6px}
  .cv-thumbs button{position:relative;height:84px;opacity:.72}
  .cv-thumbs button:hover{opacity:1}
  .cv-thumbs img{height:100%;width:auto}
  .cv-thumbs button[aria-pressed=true]{opacity:1;outline:2px solid #171717;outline-offset:2px}
  .cv-thumbs button[aria-pressed=true]::after{content:"封面";position:absolute;left:0;top:0;background:#171717;color:#efefed;font-size:10.5px;padding:1px 5px}
  .cv-tag{position:absolute;right:0;bottom:0;background:rgba(23,23,23,.7);color:#efefed;font-size:10px;padding:0 4px}
  .cv-lookbar{display:grid;grid-template-columns:120px 1fr;gap:24px;padding:16px 0;border-bottom:1px solid #d2d2ce;align-items:center}
  .cv-prev span{display:block;color:#8b8b88;font-size:11px;margin-top:6px}
  .cv-prev-in{width:120px;aspect-ratio:4/5;overflow:hidden;position:relative;background:#e2e2df}
  .cv-prev-in img{width:100%;height:100%;object-fit:cover;filter:blur(var(--blur)) grayscale(var(--gray));transform:scale(1.14)}
  .cv-prev-in::after{content:"";position:absolute;inset:0;background:rgba(239,239,237,var(--veil))}
  .cv-look{display:flex;flex-direction:column;gap:10px;max-width:520px}
  .cv-look label{display:grid;grid-template-columns:80px 1fr 64px;gap:12px;align-items:center}
  .cv-look input{width:100%;accent-color:#171717}
  .cv-look output{color:#8b8b88;text-align:right}
  .cv-lookreset{align-self:flex-start;color:#8b8b88;text-decoration:underline;text-underline-offset:2px}
  .cv-btn2{right:auto;left:auto;right:108px}
  .cv-dock{position:fixed;right:14px;bottom:56px;z-index:61;width:340px;max-height:calc(100vh - 80px);overflow:auto;background:rgba(239,239,237,.97);border:1px solid #d2d2ce;box-shadow:0 10px 30px -18px rgba(0,0,0,.35);padding:14px 16px 16px;font:12.5px/1.45 Geist,"Noto Sans TC",sans-serif;color:#171717}
  .cv-dock h3{font-size:12.5px;font-weight:500;display:flex;justify-content:space-between;margin-bottom:10px}
  .cv-dock h3 span{font-weight:400;color:#8b8b88}
  .cv-dock .cv-ratio{flex-wrap:wrap;padding:0 0 12px;margin-bottom:12px}
  .cv-dock .cv-ratio span{width:100%;margin-bottom:2px}
  .cv-dock .cv-look label{grid-template-columns:64px 1fr 52px;gap:8px}
  .series:not([hidden]) ~ .cv-btn,.series:not([hidden]) ~ .cv-dock{display:none}
  .cv-colors{display:grid;grid-template-columns:1fr 1fr;gap:8px 16px;padding-bottom:12px;margin-bottom:12px;border-bottom:1px solid #d2d2ce}
  .cv-colors label{display:flex;align-items:center;gap:8px}
  .cv-colors input{width:30px;height:24px;border:1px solid #d2d2ce;padding:0;background:none}
  .cv-dock .cv-look label{grid-template-columns:78px 1fr 52px}
  .cv-replay{width:100%;padding:6px 0;margin-bottom:12px;border:1px solid #171717;border-radius:2px}
  .cv-replay:hover{background:#171717;color:#efefed}
  .cv-sep{width:1px;background:#d2d2ce;margin:0 4px}
  #gridWork > li,#gridPersonal > li{position:relative}
  .cv-pin{position:absolute;left:6px;top:6px;z-index:3;display:flex;gap:4px;opacity:0;transition:opacity .2s}
  li:hover > .cv-pin,.cv-pin.on,.cv-pin:focus-within{opacity:1}
  .cv-pin button{background:rgba(23,23,23,.78);color:#efefed;font:500 11px/1 Geist,"Noto Sans TC",sans-serif;padding:5px 8px;border-radius:2px}
  .cv-pin.on button:first-child{background:#efefed;color:#171717}
  .cv-pin button:hover{background:#171717;color:#efefed}
  .side.narrow .cv-pin{display:none}
  .series:not([hidden]) ~ .cv-toast{display:none}
  .cv-toast{position:fixed;left:50%;bottom:16px;transform:translateX(-50%);z-index:62;background:#171717;color:#efefed;font:12px Geist,"Noto Sans TC",sans-serif;padding:6px 12px;border-radius:2px;opacity:0;transition:opacity .25s;pointer-events:none}
  .cv-toast.on{opacity:1}
  li:has(.cv-adjp) > .cv-pin{opacity:1}
  .cv-adjp{position:absolute;left:6px;top:36px;z-index:4;width:min(220px,calc(100% - 12px));min-width:190px;background:rgba(239,239,237,.97);color:#171717;border:1px solid #d2d2ce;box-shadow:0 10px 30px -18px rgba(0,0,0,.4);padding:10px;font:12px/1.4 Geist,"Noto Sans TC",sans-serif;display:flex;flex-direction:column;gap:10px}
  .cv-seg{display:grid;grid-template-columns:1fr 1fr;border:1px solid #d2d2ce;border-radius:2px;overflow:hidden}
  .cv-seg button{padding:5px 0}
  .cv-seg button[aria-pressed=true]{background:#171717;color:#efefed}
  .cv-sz{display:grid;grid-template-columns:32px 1fr 38px;gap:8px;align-items:center}
  .cv-sz input{accent-color:#171717;width:100%}
  .cv-sz output{color:#8b8b88;text-align:right}
  .cv-posw span{display:block;color:#8b8b88;margin-bottom:5px}
  .cv-pos{display:grid;grid-template-columns:repeat(3,28px);gap:3px}
  .cv-pos button{height:24px;border:1px solid #d2d2ce;border-radius:2px;font-size:11px}
  .cv-pos button[aria-pressed=true]{background:#171717;color:#efefed;border-color:#171717}
  li.cv-flash .t-img{animation:cvFlash 1.4s ease}
  @keyframes cvFlash{0%,40%{outline:2px solid #e2552c;outline-offset:4px}100%{outline:2px solid transparent;outline-offset:4px}}
  .cv-frame{position:relative;width:198px;height:150px;margin:0 auto;background:#e2e2df;overflow:hidden;touch-action:none}
  .cv-frame img{width:100%;height:100%;object-fit:contain;display:block;opacity:.45}
  .cv-rect{position:absolute;outline:1.5px solid #171717;box-shadow:0 0 0 999px rgba(239,239,237,.35);cursor:grab;background:transparent}
  .cv-rect:active{cursor:grabbing}
  .cv-adjp .cv-posw{display:flex;flex-direction:column;gap:8px}
  #gridWork > li[draggable=true],#gridPersonal > li[draggable=true]{cursor:grab}
  li.cv-dragging{opacity:.35}
  li.cv-drop-before{box-shadow:-6px 0 0 -3px #e2552c}
  li.cv-drop-after{box-shadow:6px 0 0 -3px #e2552c}
  .cv-topacts{display:flex;gap:8px}
  .cv-ghost{background:none!important;color:#171717!important;border:1px solid #171717}
  .cv-editw{margin-top:8px;color:#171717;text-decoration:underline;text-underline-offset:2px}
  .wf{position:fixed;inset:0;z-index:80;background:rgba(10,10,10,.5);display:grid;place-items:center;font:12.5px/1.45 Geist,"Noto Sans TC",sans-serif;color:#171717}
  .wf-card{background:#efefed;width:min(760px,94vw);max-height:92vh;overflow:auto;padding:20px 22px;display:flex;flex-direction:column;gap:12px}
  .wf-card h2{font-size:15px;font-weight:500}
  .wf-grid{display:grid;grid-template-columns:120px 1fr;gap:8px 14px;align-items:center}
  .wf-grid label{color:#6b6b68}
  .wf-grid input,.wf-grid select,.wf-grid textarea{font:inherit;padding:6px 8px;border:1px solid #c9c9c5;background:#fff;width:100%}
  .wf-grid textarea{min-height:90px;resize:vertical}
  .wf-media{display:flex;flex-wrap:wrap;gap:8px}
  .wf-m{position:relative;height:96px;background:#e2e2df;display:flex;align-items:center;justify-content:center;min-width:70px}
  .wf-m img{height:100%;width:auto}
  .wf-m .wf-tag{position:absolute;left:0;top:0;background:#171717;color:#efefed;font-size:10px;padding:1px 5px}
  .wf-m .wf-ops{position:absolute;left:0;right:0;bottom:0;display:flex;justify-content:space-between;background:rgba(23,23,23,.7)}
  .wf-m .wf-ops button{color:#efefed;padding:2px 6px;font-size:11px}
  .wf-add{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
  .wf-add .btn,.wf-row button{padding:6px 12px;border:1px solid #171717;border-radius:2px;cursor:pointer}
  .wf-row{display:flex;gap:8px;justify-content:space-between;align-items:center}
  .wf-row .pri{background:#171717;color:#efefed}
  .wf-del{color:#b3261e;border-color:#b3261e!important}
  .wf-msg{color:#8b8b88}
  .cv-note{color:#8b8b88;font-size:11px}
  .cv-adjp .cv-reset{align-self:flex-start;color:#8b8b88;text-decoration:underline;text-underline-offset:2px}`;

  const RATIOS = [["4/5", "4:5 直"], ["3/4", "3:4 直"], ["2/3", "2:3 直"], ["1/1", "1:1 正方"], ["5/4", "5:4 橫"], ["orig", "原圖比例"]];

  async function start() {
    if (!(window.claude && typeof window.claude.use === "function")) return;
    try { db = await window.claude.use("db"); } catch (e) { return; }
    if (!db) return;
    const P = window.Portfolio;
    document.head.append(Object.assign(document.createElement("style"), { textContent: css }));
    try {
      const to = new Promise((_, r) => setTimeout(() => r(0), 8000));
      const [snap, home, tsnap] = await Promise.race([Promise.all([db.collection("covers").get(), db.doc("settings/home").get(), db.collection("tiles").get()]), to]);
      tsnap.docs.forEach(d => { const v = d.data(); if (v) P.st.tiles[d.id] = { ...v }; });
      snap.docs.forEach(d => { const v = d.data(); if (v && v.src) P.st.covers[d.id] = v.src; else if (v && v.reset) delete P.st.covers[d.id]; });
      const h = home && home.exists ? home.data() : null;
      if (h) { if (h.ratio) P.st.ratio = h.ratio; if (Array.isArray(h.pinned)) P.st.pinned = [...h.pinned]; if (Array.isArray(h.order)) P.st.order = [...h.order]; if (h.about) Object.assign(P.st.about, h.about); if (h.look) Object.assign(P.st.look, h.look); }
      P.rerender();
    } catch (e) { /* keep the defaults */ }
    document.body.append(P.el("button", { type: "button", class: "cv-btn", text: "封面與排序", onclick: open }));
    pinOnTiles();
    addEventListener("error", ev => { const t = document.querySelector(".cv-toast"); if (t) { t.textContent = "出錯了：" + (ev.message || ""); t.classList.add("on"); } });
    document.body.append(P.el("button", { type: "button", class: "cv-btn cv-btn2", text: "調整版面", "aria-expanded": "false", onclick: e => toggleDock(e.currentTarget) }));
  }

  let saving = Promise.resolve();
  const queue = fn => (saving = saving.then(fn, fn));

  function open() {
    const P = window.Portfolio, el = P.el;
    const status = el("span", { class: "cv-st", role: "status", "aria-live": "polite" });
    const say = t => (status.textContent = t);
    const panel = el("div", { class: "cv-panel", role: "dialog", "aria-modal": "true", "aria-label": "編輯首頁" });
    const close = () => { panel.remove(); P.rerender(); };
    panel.append(el("div", { class: "cv-top" },
      el("div", {}, el("h2", { text: "編輯首頁" }), el("p", { text: "點一張圖設為該系列的封面；在首頁可以直接拖曳縮圖排順序；按「置頂」把系列排到首頁最前面，置頂的系列可以用 ↑ ↓ 調整順序。模糊度、格數和間距在首頁右下角的「調整版面」。每一步都會自動儲存。" })),
      status, el("div", { class: "cv-topacts" },
        window.GHEdit ? el("button", { type: "button", class: "cv-close cv-ghost", text: "＋ 新增作品", onclick: () => editWork(null, draw) }) : null,
        window.GHEdit ? el("button", { type: "button", class: "cv-close cv-ghost", text: "網站文字", onclick: () => editSite() }) : null,
        el("button", { type: "button", class: "cv-close", text: "完成", onclick: close }))));

    const host = el("div", {});
    const draw = () => host.replaceChildren(...P.ordered().map(rowFor));
    function rowFor(p) {
      const cur = P.coverThumb(p), pinned = P.st.pinned.includes(p.slug), pi = P.st.pinned.indexOf(p.slug);
      const thumbs = el("div", { class: "cv-thumbs" });
      const mk = (m, k, proc) => {
        const t = P.thumbOf(m);
        return el("button", { type: "button", "aria-pressed": String(t === cur), "aria-label": `${p.title} 第 ${k + 1} 張${proc ? "（製作過程）" : ""}`, onclick: () => pick(p, t) },
          el("img", { src: t, alt: "", loading: "lazy" }), m.v || m.yt ? el("span", { class: "cv-tag", text: "影片" }) : null, proc ? el("span", { class: "cv-tag", text: "過程" }) : null);
      };
      p.media.forEach((m, k) => thumbs.append(mk(m, k, false)));
      if (p.process.length) { thumbs.append(el("span", { class: "cv-sep" })); p.process.forEach((m, k) => thumbs.append(mk(m, k, true))); }
      const acts = el("div", { class: "cv-acts" },
        el("button", { type: "button", "aria-pressed": String(pinned), text: pinned ? `置頂 ${pi + 1}` : "置頂", onclick: () => togglePin(p) }),
        pinned && pi > 0 ? el("button", { type: "button", "aria-label": "往前", text: "↑", onclick: () => movePin(p, -1) }) : null,
        pinned && pi < P.st.pinned.length - 1 ? el("button", { type: "button", "aria-label": "往後", text: "↓", onclick: () => movePin(p, 1) }) : null,
        el("button", { type: "button", class: "cv-reset", text: "封面恢復預設", onclick: () => pick(p, null) }));
      return el("div", { class: "cv-row" },
        el("div", {}, el("b", { text: p.tier === "personal" ? "No. " + p.title : p.title }), el("span", { class: "sub", text: p.client }), acts,
          window.GHEdit ? el("button", { type: "button", class: "cv-editw", text: "編輯內容／圖片", onclick: () => editWork(p, draw) }) : null),
        thumbs);
    }
    draw(); panel.append(host);
    document.body.append(panel);
    panel.querySelector(".cv-close").focus();
    panel.addEventListener("keydown", e => { if (e.key === "Escape") close(); });

    function pick(p, src) {
      if (src) P.st.covers[p.slug] = src; else delete P.st.covers[p.slug];
      draw(); say("儲存中…");
      queue(async () => {
        try { await db.doc("covers/" + p.slug).set(src ? { src } : { reset: true }); say(`已儲存：${p.title}`); }
        catch (e) { say("沒有存到，請再點一次"); }
      });
    }
    function togglePin(p) {
      const s = P.st.pinned;
      const i = s.indexOf(p.slug); if (i >= 0) s.splice(i, 1); else s.push(p.slug);
      draw(); saveHome();
    }
    function movePin(p, d) {
      const s = P.st.pinned, i = s.indexOf(p.slug), j = i + d;
      if (j < 0 || j >= s.length) return;
      [s[i], s[j]] = [s[j], s[i]]; draw(); saveHome();
    }
    function saveHome() { saveHomeDoc(say); }
  }

  // Pin straight from the home page: every thumbnail gets a small pin button; pinned ones can be nudged earlier or later.
  function pinOnTiles() {
    const P = window.Portfolio, el = P.el;
    const toast = el("div", { class: "cv-toast", role: "status", "aria-live": "polite" });
    document.body.append(toast);
    let tt = 0;
    const say = t => { toast.textContent = t; toast.classList.add("on"); clearTimeout(tt); tt = setTimeout(() => toast.classList.remove("on"), 1600); };
    const decorate = () => {
      document.querySelectorAll("#gridWork > li, #gridPersonal > li").forEach(li => {
        li.querySelector(".cv-pin")?.remove();
        const a = li.querySelector("a.tile"); if (!a) return;
        const emptyTile = !!a.querySelector(".t-empty");
        const m = a.getAttribute("href").match(/^#s-(.+)-\d+$/); if (!m) return;
        const slug = m[1], s = P.st.pinned, on = s.includes(slug);
        const tier = li.parentElement.id === "gridPersonal" ? "personal" : "index";
        const mine = s.filter(x => { const p = P.st.all.find(q => q.slug === x); return p && (p.tier === "personal") === (tier === "personal"); });
        const i = mine.indexOf(slug);
        const swap = d => { const a = s.indexOf(slug), b = s.indexOf(mine[i + d]); [s[a], s[b]] = [s[b], s[a]]; };
        let fired = 0;
        const go = fn => ev => {
          ev.preventDefault(); ev.stopPropagation();
          if (ev.type === "click" && Date.now() - fired < 600) return;   // already handled on press
          fired = Date.now();
          try { fn(); P.rerender(); } catch (err) { say("出錯了：" + err.message); return; }
          saveHomeDoc(say);
          // the thumbnail has moved: follow it so the change is visible
          requestAnimationFrame(() => {
            const a2 = document.querySelector(`#gridWork a[href="#s-${slug}-1"], #gridPersonal a[href="#s-${slug}-1"]`); if (!a2) return;
            const li2 = a2.parentElement; li2.scrollIntoView({ behavior: "smooth", block: "center" });
            li2.classList.remove("cv-flash"); void li2.offsetWidth; li2.classList.add("cv-flash");
            const n = P.st.pinned.includes(slug);
            setTimeout(() => say(n ? "已置頂，移到最前面" : "已取消置頂"), 50);
          });
        };
        const B = (props, fn) => { const b = el("button", props); const h = go(fn); b.addEventListener("pointerdown", h); b.addEventListener("click", h); return b; };
        const box = el("div", { class: "cv-pin" + (on ? " on" : "") },
          B({ type: "button", "aria-pressed": String(on), text: on ? `置頂 ${i + 1}` : "置頂" }, () => { if (on) s.splice(s.indexOf(slug), 1); else s.push(slug); }),
          on && i > 0 ? B({ type: "button", "aria-label": "往前", text: "←" }, () => swap(-1)) : null,
          on && i < mine.length - 1 ? B({ type: "button", "aria-label": "往後", text: "→" }, () => swap(1)) : null,
          emptyTile ? null : el("button", { type: "button", class: "cv-adj", text: "調整", "aria-expanded": "false", onclick: ev => { ev.preventDefault(); ev.stopPropagation(); openAdj(li, slug, ev.currentTarget); } }));
        li.append(box);
        li.draggable = true; li.querySelectorAll("img,a").forEach(n => (n.draggable = false));
      });
    };
    decorate();
    // drag thumbnails to reorder them; pinned ones stay first and only change places among themselves
    let dragSlug = null;
    const slugOf = li => { const a = li && li.querySelector("a.tile"); const m = a && a.getAttribute("href").match(/^#s-(.+)-\d+$/); return m ? m[1] : null; };
    ["#gridWork", "#gridPersonal"].forEach(q => {
      const g = document.querySelector(q); if (!g) return;
      g.addEventListener("dragstart", ev => { const li = ev.target.closest("li"); if (!li || li.parentElement !== g) return; dragSlug = slugOf(li); li.classList.add("cv-dragging"); ev.dataTransfer.effectAllowed = "move"; try { ev.dataTransfer.setData("text/plain", dragSlug); } catch (e) {} });
      g.addEventListener("dragend", () => { g.querySelectorAll(".cv-dragging,.cv-drop-before,.cv-drop-after").forEach(n => n.classList.remove("cv-dragging", "cv-drop-before", "cv-drop-after")); dragSlug = null; });
      g.addEventListener("dragover", ev => {
        if (!dragSlug) return; const li = ev.target.closest("li"); if (!li || li.parentElement !== g) return;
        ev.preventDefault(); ev.dataTransfer.dropEffect = "move";
        const r = li.getBoundingClientRect(), after = ev.clientX > r.left + r.width / 2;
        g.querySelectorAll(".cv-drop-before,.cv-drop-after").forEach(n => n.classList.remove("cv-drop-before", "cv-drop-after"));
        li.classList.add(after ? "cv-drop-after" : "cv-drop-before");
      });
      g.addEventListener("drop", ev => {
        const li = ev.target.closest("li"); if (!dragSlug || !li || li.parentElement !== g) return;
        ev.preventDefault();
        const target = slugOf(li), after = li.classList.contains("cv-drop-after");
        const seq = [...g.children].map(slugOf).filter(Boolean).filter(s => s !== dragSlug);
        if (target === dragSlug) return;
        seq.splice(seq.indexOf(target) + (after ? 1 : 0), 0, dragSlug);
        const s = P.st.pinned, groupPins = seq.filter(x => s.includes(x)), others = seq.filter(x => !s.includes(x));
        // pinned: keep other side's pins, put this side's pins in their new order
        const otherPins = s.filter(x => !seq.includes(x)); s.splice(0, s.length, ...groupPins, ...otherPins);
        P.st.order = [...(P.st.order || []).filter(x => !seq.includes(x)), ...others];
        dragSlug = null; P.rerender(); saveHomeDoc(say); say("已排序");
      });
    });
    const mo = new MutationObserver(() => { mo.disconnect(); decorate(); watch(); });
    const watch = () => ["#gridWork", "#gridPersonal"].forEach(q => { const g = document.querySelector(q); if (g) mo.observe(g, { childList: true }); });
    watch();
  }

  // One small panel per thumbnail: fill (cropped, choose which part shows) or fit the whole picture, and how big.
  let adjOpen = null;
  function openAdj(li, slug, btn) {
    const P = window.Portfolio, el = P.el;
    if (adjOpen) { const same = adjOpen.slug === slug; adjOpen.node.remove(); adjOpen.btn.setAttribute("aria-expanded", "false"); adjOpen = null; if (same) return; }
    const t = P.st.tiles[slug] = Object.assign({ fit: P.st.look.fitAll ? "contain" : "cover", size: 100, pos: "50% 50%" }, P.st.tiles[slug]);
    const box = li.querySelector(".t-img");
    const apply = () => { const l = P.tileLook(slug); box.className = l.cls; box.setAttribute("style", l.style); };
    let tm = 0;
    const save = () => { apply(); clearTimeout(tm); tm = setTimeout(() => queue(async () => { try { await db.doc("tiles/" + slug).set({ ...t }); } catch (e) {} }), 400); draw(); };
    const node = el("div", { class: "cv-adjp", role: "dialog", "aria-label": "調整這一格" });
    const POS = [["0% 0%", "↖"], ["50% 0%", "↑"], ["100% 0%", "↗"], ["0% 50%", "←"], ["50% 50%", "•"], ["100% 50%", "→"], ["0% 100%", "↙"], ["50% 100%", "↓"], ["100% 100%", "↘"]];
    // the whole picture, small, with a frame on it: drag the frame to choose the part that shows; zoom makes the frame smaller
    const framer = () => {
      const src = box.querySelector("img").getAttribute("src");
      const cell = box.getBoundingClientRect(), ca = cell.width / Math.max(1, cell.height);
      const wrap = el("div", { class: "cv-frame" }), pic = el("img", { src, alt: "" }), rect = el("div", { class: "cv-rect" });
      wrap.append(pic, rect);
      const zoom = el("input", { type: "range", min: 100, max: 300, step: 1, value: t.zoom ?? 100, "aria-label": "放大" });
      const zout = el("output", { text: (t.zoom ?? 100) + "%" });
      let ia = 1, fw = 1, fh = 1;
      const pos = () => (t.pos || "50% 50%").split(" ").map(v => parseFloat(v) / 100);
      const place = () => {
        const z = (t.zoom ?? 100) / 100;
        fw = Math.min(1, ia > ca ? ca / ia : 1) / z; fh = Math.min(1, ia > ca ? 1 : ia / ca) / z;
        const [px, py] = pos();
        Object.assign(rect.style, { left: px * (1 - fw) * 100 + "%", top: py * (1 - fh) * 100 + "%", width: fw * 100 + "%", height: fh * 100 + "%" });
      };
      const fitPic = () => { ia = pic.naturalWidth / pic.naturalHeight || 1; const w = Math.min(198, 200 * ia); wrap.style.width = w + "px"; wrap.style.height = w / ia + "px"; place(); };
      if (pic.complete && pic.naturalWidth) fitPic(); else pic.onload = fitPic;
      let drag = null;
      rect.addEventListener("pointerdown", ev => { ev.preventDefault(); rect.setPointerCapture(ev.pointerId); const [px, py] = pos(); drag = { x: ev.clientX, y: ev.clientY, px, py }; });
      rect.addEventListener("pointermove", ev => {
        if (!drag) return;
        const r = wrap.getBoundingClientRect();
        const nx = fw < 1 ? drag.px + (ev.clientX - drag.x) / (r.width * (1 - fw)) : .5;
        const ny = fh < 1 ? drag.py + (ev.clientY - drag.y) / (r.height * (1 - fh)) : .5;
        t.pos = `${Math.round(Math.min(1, Math.max(0, nx)) * 1000) / 10}% ${Math.round(Math.min(1, Math.max(0, ny)) * 1000) / 10}%`;
        place(); apply();
      });
      const end = () => { if (!drag) return; drag = null; clearTimeout(tm); tm = setTimeout(() => queue(async () => { try { await db.doc("tiles/" + slug).set({ ...t }); } catch (e) {} }), 300); };
      rect.addEventListener("pointerup", end); rect.addEventListener("pointercancel", end);
      zoom.addEventListener("input", () => { t.zoom = +zoom.value; zout.textContent = t.zoom + "%"; place(); apply(); clearTimeout(tm); tm = setTimeout(() => queue(async () => { try { await db.doc("tiles/" + slug).set({ ...t }); } catch (e) {} }), 400); });
      return el("div", { class: "cv-posw" }, el("span", { text: "拖框，選要顯示哪一塊" }), wrap, el("label", { class: "cv-sz" }, el("span", { text: "放大" }), zoom, zout));
    };
    const draw = () => {
      const size = el("input", { type: "range", min: 40, max: 100, step: 1, value: t.size, "aria-label": "大小" });
      const out = el("output", { text: t.size + "%" });
      size.addEventListener("input", () => { t.size = +size.value; out.textContent = t.size + "%"; apply(); clearTimeout(tm); tm = setTimeout(() => queue(async () => { try { await db.doc("tiles/" + slug).set({ ...t }); } catch (e) {} }), 400); });
      node.replaceChildren(...[
        el("div", { class: "cv-seg" },
          el("button", { type: "button", "aria-pressed": String(t.fit !== "contain"), text: "填滿裁切", onclick: () => { t.fit = "cover"; save(); } }),
          el("button", { type: "button", "aria-pressed": String(t.fit === "contain"), text: "完整縮小", onclick: () => { t.fit = "contain"; save(); } })),
        P.st.look.fitAll ? el("span", { class: "cv-note", text: "「全部完整縮小」開著；這一格可以單獨改" }) : null,
        t.fit === "contain"
          ? el("label", { class: "cv-sz" }, el("span", { text: "大小" }), size, out)
          : framer(),
        el("button", { type: "button", class: "cv-reset", text: "恢復預設", onclick: () => { Object.assign(t, { fit: P.st.look.fitAll ? "contain" : "cover", size: 100, zoom: 100, pos: "50% 50%" }); save(); } })].filter(Boolean));
    };
    draw();
    ["click", "mousedown", "pointerdown"].forEach(k => node.addEventListener(k, ev => ev.stopPropagation()));
    node.addEventListener("click", ev => ev.preventDefault(), true);
    li.append(node); btn.setAttribute("aria-expanded", "true");
    adjOpen = { slug, node, btn };
  }
  document.addEventListener("click", ev => { if (adjOpen && !ev.target.closest(".cv-adjp,.cv-adj")) { adjOpen.node.remove(); adjOpen.btn.setAttribute("aria-expanded", "false"); adjOpen = null; } });

  function saveHomeDoc(say) {
    const P = window.Portfolio;
    say("儲存中…");
    const data = { ratio: P.st.ratio, pinned: [...P.st.pinned], order: [...(P.st.order || [])], look: { ...P.st.look }, about: { ...P.st.about } };
    queue(async () => {
      try { await db.doc("settings/home").set(data); say("已儲存"); }
      catch (e) { say("沒有存到，請再試一次"); }
    });
  }

  // Floating layout panel: sits over the home page so changes are seen live.
  let dock = null;
  function toggleDock(btn) {
    if (dock) { dock.remove(); dock = null; btn.setAttribute("aria-expanded", "false"); btn.textContent = "調整版面"; return; }
    const P = window.Portfolio, el = P.el;
    if (location.hash && !["#work", "#personal", "#index", "#about"].includes(location.hash)) location.hash = "#work";
    const status = el("span", { role: "status", "aria-live": "polite" });
    const say = t => (status.textContent = t);
    const ratioBar = el("div", { class: "cv-ratio" });
    const drawRatio = () => ratioBar.replaceChildren(el("span", { text: "格子比例" }), ...RATIOS.map(([v, t]) =>
      el("button", { type: "button", "aria-pressed": String(P.st.ratio === v), text: t, onclick: () => { P.st.ratio = v; drawRatio(); P.applyRatio(); saveHomeDoc(say); } })),
      el("button", { type: "button", "aria-pressed": String(!!P.st.look.fitAll), text: "全部完整縮小", title: "每張圖都整張放進格子裡，不裁切", onclick: () => { P.st.look.fitAll = !P.st.look.fitAll; drawRatio(); P.rerender(); saveHomeDoc(say); } }));
    drawRatio();
    const SL = [["blur", "模糊度", 0, 40, v => v + "px"], ["gray", "黑白", 0, 100, v => (v == 100 ? "全黑白" : v == 0 ? "原色" : v + "%")], ["veil", "霧白", 0, 70, v => v + "%"], ["cols", "寬邊一排幾格", 2, 10, v => v + " 格"], ["gapx", "左右間距", 0, 120, v => v + "px"], ["gapy", "上下間距", 0, 240, v => v + "px"], ["glowA", "光暈強度", 0, 100, v => v + "%"], ["glowS", "光暈大小", 20, 160, v => v + "%"], ["ghosts", "鬼影數量", 0, 3, v => v + " 層"], ["gShift", "鬼影距離", 0, 30, v => v + ""], ["gDim", "鬼影亮度", 0, 100, v => v + "%"], ["gFade", "每層遞減", 5, 100, v => v + "%"], ["gHue", "鬼影色偏", -180, 180, v => v + "°"], ["gSoft", "鬼影柔邊", 0, 60, v => v + "px"], ["sweepY", "往下刷到", 0, 120, v => v + "%"]];
    let t = 0;
    const inputs = [];
    const sliders = el("div", { class: "cv-look" }, ...SL.map(([k, label, min, max, fmt]) => {
      const out = el("output", { text: fmt(P.st.look[k]) });
      const inp = el("input", { type: "range", min, max, step: 1, value: P.st.look[k], "aria-label": label });
      inp.addEventListener("input", () => { P.st.look[k] = +inp.value; out.textContent = fmt(+inp.value); P.applyRatio(); clearTimeout(t); t = setTimeout(() => { saveHomeDoc(say); if (/^(glow|g[A-Z]|ghosts|sweep)/.test(k)) P.previewSwitch(); }, 600); });
      inputs.push([inp, out, k, fmt]);
      return el("label", {}, el("span", { text: label }), inp, out);
    }), el("button", { type: "button", class: "cv-lookreset", text: "恢復預設", onclick: () => {
      Object.assign(P.st.look, { blur: 2, gray: 29, veil: 29, cols: 5, gapx: 43, gapy: 70, bgWork: "#efefed", bgPersonal: "#1d1a17", glowWork: "#9cc4f2", glowPersonal: "#c8763c", bgIndex: "#0a0a0a", bgAbout: "#ffffff", glowA: 70, glowS: 70, ghosts: 2, gShift: 6, gHue: -108, gDim: 45, gFade: 40, gSoft: 14, sweepY: 100 }); P.st.ratio = "3/4"; const ks = ["bgWork", "glowWork", "bgPersonal", "glowPersonal", "bgIndex", "bgAbout"]; colors.querySelectorAll("input").forEach((c, i) => (c.value = P.st.look[ks[i]])); P.applyTheme();
      inputs.forEach(([inp, out, k, fmt]) => { inp.value = P.st.look[k]; out.textContent = fmt(P.st.look[k]); });
      drawRatio(); P.applyRatio(); saveHomeDoc(say);
    } }));
    const colors = el("div", { class: "cv-colors" }, ...[["bgWork", "商業背景", "work"], ["glowWork", "商業光暈", "work"], ["bgPersonal", "個人背景", "personal"], ["glowPersonal", "個人光暈", "personal"], ["bgIndex", "Index 背景", "index"], ["bgAbout", "About 背景", "about"]].map(([k, label, mode]) => {
      const inp = el("input", { type: "color", value: P.st.look[k] || (k === "bgAbout" ? "#ffffff" : "#0a0a0a"), "aria-label": label });
      inp.addEventListener("input", () => { P.st.look[k] = inp.value; if (mode === "index" || mode === "about") { if (location.hash !== "#" + mode) location.hash = "#" + mode; } else if (P.st.mode !== mode) { P.st.mode = mode; } P.applyTheme(); clearTimeout(t); t = setTimeout(() => saveHomeDoc(say), 600); });
      return el("label", {}, el("span", { text: label }), inp);
    }));
    const SPINES = [["hook", "彎鉤"], ["sweep", "長弧線"], ["divider", "直線分隔"], ["dots", "點線"], ["under", "只有底線"], ["rotated", "直排標題"]];
    const spineBar = el("div", { class: "cv-ratio" });
    const drawSpineBar = () => spineBar.replaceChildren(el("span", { text: "收起線條" }), ...SPINES.map(([v, t]) =>
      el("button", { type: "button", "aria-pressed": String((P.st.look.spine || "hook") === v), text: t, onclick: () => { P.st.look.spine = v; drawSpineBar(); P.drawSpines(); saveHomeDoc(say); } })));
    drawSpineBar();
    const HEADS = ["Geist", "Inter Tight", "Instrument Sans", "Space Grotesk", "Instrument Serif", "Fraunces"];
    const BODIES = ["Geist", "Inter Tight", "Instrument Sans", "IBM Plex Sans"];
    const fontBar = el("div", { class: "cv-ratio cv-fonts" });
    const drawFonts = () => fontBar.replaceChildren(
      el("span", { text: "標題字體" }), ...HEADS.map(f => el("button", { type: "button", style: `font-family:"${f}"`, "aria-pressed": String((P.st.look.fontHead || P.st.look.fontBody || "Geist") === f), text: f, onclick: () => { P.st.look.fontHead = f; drawFonts(); P.applyFonts(); saveHomeDoc(say); } })),
      el("span", { text: "內文字體" }), ...BODIES.map(f => el("button", { type: "button", style: `font-family:"${f}"`, "aria-pressed": String((P.st.look.fontBody || "Geist") === f), text: f, onclick: () => { P.st.look.fontBody = f; drawFonts(); P.applyFonts(); saveHomeDoc(say); } })));
    drawFonts();
    const ABOUT = [["selected", "精選客戶"], ["services", "What I do"], ["experience", "Experience"], ["clients", "Clients"], ["education", "Education"], ["tools", "Tools"]];
    const aboutBar = el("div", { class: "cv-ratio" });
    const drawAbout = () => aboutBar.replaceChildren(el("span", { text: "About 顯示（亮的是打開）" }), ...ABOUT.map(([k, t]) =>
      el("button", { type: "button", "aria-pressed": String(!!P.st.about[k]), text: t, onclick: () => { P.st.about[k] = !P.st.about[k]; drawAbout(); P.applyAbout(); if (location.hash !== "#about") location.hash = "#about"; saveHomeDoc(say); } })));
    drawAbout();
    const replay = el("button", { type: "button", class: "cv-replay", text: "播放切換效果", onclick: () => P.previewSwitch() });
    dock = el("div", { class: "cv-dock", role: "region", "aria-label": "調整版面" }, el("h3", {}, "調整版面", status), ratioBar, fontBar, spineBar, aboutBar, colors, replay, sliders);
    document.body.append(dock);
    btn.setAttribute("aria-expanded", "true"); btn.textContent = "收起";
  }

  // ---------- live site only: add or edit a work, and the site's words ----------
  const ytId = s => { const m = String(s || "").trim().match(/(?:youtu\.be\/|v=|shorts\/|embed\/)([\w-]{11})/) || String(s || "").trim().match(/^([\w-]{11})$/); return m ? m[1] : null; };
  const slugify = (t, all) => {
    let b = String(t || "").toLowerCase().normalize("NFKD").replace(/[^\w\s-]/g, "").trim().replace(/[\s_]+/g, "-").replace(/-+/g, "-").slice(0, 40) || "work";
    let s = b, n = 2; while (all.some(p => p.slug === s)) s = `${b}-${n++}`; return s;
  };
  function editWork(p, after) {
    const P = window.Portfolio, el = P.el, isNew = !p;
    // the form always edits the English originals, with the Chinese and Japanese versions beside them
    const w = isNew ? { slug: "", title: "", client: "", year: String(new Date().getFullYear()), cat: "", role: "", desc: "", tier: "index", media: [], process: [] } : (() => { const c = JSON.parse(JSON.stringify({ ...p, _en: undefined })); Object.assign(c, p._en || {}); delete c._en; return c; })();
    const msg = el("span", { class: "wf-msg" });
    const f = (k, label, type = "input") => { const i = el(type === "textarea" ? "textarea" : "input", { type: "text", value: w[k] || "" }); if (type === "textarea") i.value = w[k] || ""; i.addEventListener("input", () => (w[k] = i.value)); return [el("label", { text: label }), i]; };
    const side = el("select", {}, el("option", { value: "index", text: "Work（商業）" }), el("option", { value: "personal", text: "Personal（個人）" }));
    side.value = w.tier === "personal" ? "personal" : "index"; side.addEventListener("change", () => (w.tier = side.value));
    const media = el("div", { class: "wf-media" });
    const drawMedia = () => media.replaceChildren(...w.media.map((m, i) => el("div", { class: "wf-m" },
      m.src || m.poster ? el("img", { src: m.poster || m.src, alt: "" }) : el("span", { text: "影片" }),
      m.yt ? el("span", { class: "wf-tag", text: "YouTube" }) : m.v ? el("span", { class: "wf-tag", text: "影片" }) : null,
      el("div", { class: "wf-ops" },
        el("button", { type: "button", "aria-label": "往前", text: "←", onclick: () => { if (i > 0) { [w.media[i - 1], w.media[i]] = [w.media[i], w.media[i - 1]]; drawMedia(); } } }),
        el("button", { type: "button", text: "刪除", onclick: () => { w.media.splice(i, 1); drawMedia(); } }),
        el("button", { type: "button", "aria-label": "往後", text: "→", onclick: () => { if (i < w.media.length - 1) { [w.media[i + 1], w.media[i]] = [w.media[i], w.media[i + 1]]; drawMedia(); } } })))));
    drawMedia();
    const file = el("input", { type: "file", accept: "image/*,video/mp4", multiple: "", style: "display:none" });
    file.addEventListener("change", async () => {
      const base = w.slug || slugify(w.title || "work", P.st.all);
      const fs = [...file.files]; let k = 0;
      for (const fl of fs) {
        msg.textContent = `處理 ${++k} / ${fs.length}…`;
        try { w.media.push(await window.GHEdit.addImage(fl, base)); drawMedia(); }
        catch (err) { msg.textContent = fl.name + "：" + err.message; }
      }
      if (!msg.textContent.includes("：")) msg.textContent = "";
      file.value = "";
    });
    const yt = el("input", { type: "text", placeholder: "貼 YouTube 網址" });
    const addYt = () => { const id = ytId(yt.value); if (!id) { msg.textContent = "看不懂這個網址"; return; } w.media.unshift({ yt: id, poster: `https://i.ytimg.com/vi/${id}/hqdefault.jpg` }); yt.value = ""; msg.textContent = ""; drawMedia(); };
    const close = () => m.remove();
    const save = () => {
      if (!w.title.trim()) { msg.textContent = "請填標題"; return; }
      const all = P.st.all;
      if (isNew) { w.slug = slugify(w.title, all); w.empty = !w.media.length; all.push(w); }
      else { const i = all.findIndex(x => x.slug === p.slug); w.empty = !w.media.length; all[i] = w; }
      ["title_zh", "title_ja", "role_zh", "role_ja"].forEach(k => { if (!w[k]) delete w[k]; });
      P.applyLang(P.st.lang); window.GHEdit.changed(); close(); after && after();
    };
    const del = () => {
      if (!window.confirm(`確定刪除「${w.title}」？按「發布」之後才會真的從網站拿掉。`)) return;
      const all = P.st.all, i = all.findIndex(x => x.slug === p.slug); if (i >= 0) all.splice(i, 1);
      P.st.pinned = P.st.pinned.filter(s => s !== p.slug); P.st.order = (P.st.order || []).filter(s => s !== p.slug);
      P.rerender(); window.GHEdit.changed(); close(); after && after();
    };
    const m = el("div", { class: "wf" }, el("div", { class: "wf-card", role: "dialog", "aria-modal": "true", "aria-label": isNew ? "新增作品" : "編輯作品" },
      el("h2", { text: isNew ? "新增作品" : "編輯作品" }),
      el("div", { class: "wf-grid" }, ...f("title", "標題（英文）"), ...f("title_zh", "標題（中文，可空）"), ...f("title_ja", "標題（日文，可空）"), el("label", { text: "放在哪一邊" }), side, ...f("client", "客戶"), ...f("year", "年份（排序用）"), ...f("cat", "分類"), ...f("role", "你負責的內容（英文）"), ...f("role_zh", "你負責的內容（中文）"), ...f("role_ja", "你負責的內容（日文）"), ...f("desc", "說明", "textarea")),
      el("h2", { text: "圖片和影片（第一張預設是封面）" }),
      media,
      el("div", { class: "wf-add" }, el("label", { class: "btn" }, "加入圖片／mp4", file), yt, el("button", { type: "button", class: "btn", text: "加入 YouTube", onclick: addYt })),
      msg,
      el("div", { class: "wf-row" },
        isNew ? el("span") : el("button", { type: "button", class: "wf-del", text: "刪除這個作品", onclick: del }),
        el("div", { class: "wf-add" }, el("button", { type: "button", text: "取消", onclick: close }), el("button", { type: "button", class: "pri", text: isNew ? "加入" : "完成", onclick: save })))));
    document.body.append(m);
    m.querySelector("input").focus();
  }
  function editSite() {
    const P = window.Portfolio, el = P.el, S = P.st.site;
    const v = { headline_zh: S.headline_zh || "", headline_ja: S.headline_ja || "", bio_zh: (S.bio_zh || []).join("\n\n"), bio_ja: (S.bio_ja || []).join("\n\n"), contactLine_zh: S.contactLine_zh || "", contactLine_ja: S.contactLine_ja || "", headline: S.headline || "", bio: (S.bio || []).join("\n\n"), contactLine: S.contactLine || "For commissions, visual projects or exhibitions, please write to me directly.", email: S.email || "", instagram: S.instagram || "", selectedClients: (S.selectedClients || []).join(", "), services: (S.services || []).join("\n") };
    const f = (k, label, ta) => { const i = el(ta ? "textarea" : "input", { type: "text" }); i.value = v[k]; i.addEventListener("input", () => (v[k] = i.value)); return [el("label", { text: label }), i]; };
    const close = () => m.remove();
    const save = () => {
      const paras = x => x.split(/\n\s*\n/).map(s => s.trim()).filter(Boolean);
      S.headline = v.headline.trim(); S.bio = paras(v.bio); S.contactLine = v.contactLine.trim();
      ["zh", "ja"].forEach(L => { S["headline_" + L] = v["headline_" + L].trim(); S["bio_" + L] = paras(v["bio_" + L]); S["contactLine_" + L] = v["contactLine_" + L].trim(); });
      S.email = v.email.trim(); S.instagram = v.instagram.trim();
      S.selectedClients = v.selectedClients.split(",").map(s => s.trim()).filter(Boolean); S.services = v.services.split("\n").map(s => s.trim()).filter(Boolean);
      P.rerenderAbout && P.rerenderAbout(); window.GHEdit.changed(); close();
    };
    const m = el("div", { class: "wf" }, el("div", { class: "wf-card", role: "dialog", "aria-modal": "true", "aria-label": "網站文字" },
      el("h2", { text: "網站文字（About 頁）" }),
      el("div", { class: "wf-grid" }, ...f("headline", "大標題（英文）"), ...f("headline_zh", "大標題（中文）"), ...f("headline_ja", "大標題（日文）"), ...f("bio", "自我介紹（英文，空一行分段）", true), ...f("bio_zh", "自我介紹（中文）", true), ...f("bio_ja", "自我介紹（日文）", true), ...f("contactLine", "聯絡邀請句（英文）"), ...f("contactLine_zh", "聯絡邀請句（中文）"), ...f("contactLine_ja", "聯絡邀請句（日文）"), ...f("email", "Email"), ...f("instagram", "Instagram 網址"), ...f("selectedClients", "精選客戶（逗號分隔）"), ...f("services", "What I do（一行一項）", true)),
      el("p", { class: "wf-msg", text: "What I do 只改英文版；Experience、Clients、Education、Tools 和中日文的 What I do 比較長，請在 Pages CMS 修改。" }),
      el("div", { class: "wf-row" }, el("span"), el("div", { class: "wf-add" }, el("button", { type: "button", text: "取消", onclick: close }), el("button", { type: "button", class: "pri", text: "完成", onclick: save })))));
    document.body.append(m);
  }
  document.addEventListener("portfolio:ready", start);
})();
