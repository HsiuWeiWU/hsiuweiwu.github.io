// Edit mode for the live site: open the site with ?edit on your own computer (or click your name five times).
// Changes are kept in this browser until you press 發布 (Publish); then they are saved to GitHub as one update
// and the site refreshes about a minute later. Visitors never load any of this.
(() => {
  // hidden way in: click the name at the top left five times quickly
  let taps = 0, tapT = 0;
  document.addEventListener("click", e => {
    if (!e.target.closest(".b-name")) return;
    taps++; clearTimeout(tapT); tapT = setTimeout(() => (taps = 0), 1500);
    if (taps >= 5) { e.preventDefault(); taps = 0; sessionStorage.setItem("pf-edit", "1"); location.href = location.pathname + "?edit" + location.hash; }
  });

  const q = new URLSearchParams(location.search);

  // ---------- a tiny IndexedDB store: unpublished changes survive a closed tab ----------
  const idb = (mode, fn) => new Promise((res, rej) => {
    const o = indexedDB.open("pf-edit", 1);
    o.onupgradeneeded = () => o.result.createObjectStore("kv");
    o.onsuccess = () => { const tx = o.result.transaction("kv", mode), st = tx.objectStore("kv"), r = fn(st); tx.oncomplete = () => res(r && r.result); tx.onerror = () => rej(tx.error); };
    o.onerror = () => rej(o.error);
  });
  const idbGet = k => idb("readonly", st => st.get(k)).catch(() => null);
  const idbSet = (k, v) => idb("readwrite", st => st.put(v, k)).catch(() => null);
  const idbDel = k => idb("readwrite", st => st.delete(k)).catch(() => null);
  const b64Url = (b64, type) => { const bin = atob(b64), a = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i); return URL.createObjectURL(new Blob([a], { type })); };

  // the visitor preview (an iframe opened from the toolbar): the site exactly as visitors will see it, with the unpublished changes
  if (q.has("pfpreview")) {
    const go = async () => {
      const d = await idbGet("draft"); if (!d || !window.Portfolio) return;
      let text = d.snap;
      (d.uploads || []).forEach(u => { text = text.split("upload:" + u.path).join(b64Url(u.base64, u.path.endsWith(".mp4") ? "video/mp4" : "image/jpeg")); });
      const sn = JSON.parse(text); delete sn.changes; applySnap(sn);
    };
    if (window.Portfolio && window.Portfolio.st.all.length) go(); else document.addEventListener("portfolio:ready", go, { once: true });
    return;
  }
  if (q.has("edit")) sessionStorage.setItem("pf-edit", "1");
  if (q.has("noedit")) sessionStorage.removeItem("pf-edit");
  if (sessionStorage.getItem("pf-edit") !== "1") return;
  document.documentElement.classList.add("pf-editing");   // hidden works show (faded) while editing

  // which repository: user.github.io → owner "user", repo "user.github.io"; can be overridden once and remembered
  const host = location.hostname;
  let owner = localStorage.getItem("pf-owner") || (host.endsWith(".github.io") ? host.split(".")[0] : "");
  let repo = localStorage.getItem("pf-repo") || (host.endsWith(".github.io") ? host : "");
  let branch = "main";
  const API = "https://api.github.com";
  let token = localStorage.getItem("pf-token") || "";

  const F = `Geist,"Noto Sans TC","Noto Sans JP",sans-serif`;
  const css = `
  .gh-modal{position:fixed;inset:0;z-index:90;background:rgba(10,10,10,.55);display:grid;place-items:center;font:13px/1.5 ${F};color:#171717}
  .gh-card{background:#efefed;width:min(520px,92vw);max-height:90vh;overflow:auto;padding:22px 24px;display:flex;flex-direction:column;gap:12px;border-radius:2px}
  .gh-card h2{font-size:16px;font-weight:500}
  .gh-card ol,.gh-card ul{padding-left:18px;color:#444}
  .gh-card li{margin-bottom:4px}
  .gh-card a{text-decoration:underline;text-underline-offset:2px}
  .gh-card input{font:inherit;padding:8px 10px;border:1px solid #c9c9c5;background:#fff;width:100%}
  .gh-card .muted{color:#6b6b68}
  .gh-row{display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap}
  .gh-row button{padding:7px 14px;border:1px solid #171717;border-radius:2px}
  .gh-row .pri{background:#171717;color:#efefed}
  .gh-row .warn{border-color:#b3261e;color:#b3261e}
  .gh-seg{display:grid;grid-template-columns:1fr 1fr;border:1px solid #171717;border-radius:2px;overflow:hidden}
  .gh-seg button{padding:8px 0}
  .gh-seg button[aria-pressed=true]{background:#171717;color:#efefed}
  .gh-err{color:#b3261e}
  .gh-files{display:flex;gap:6px;overflow-x:auto;padding-bottom:4px}
  .gh-files img{height:64px;width:auto;flex:none;background:#e2e2df}
  .gh-files span{height:64px;padding:0 10px;display:grid;place-items:center;background:#e2e2df;flex:none;font-size:11px}
  .gh-tb{position:fixed;left:50%;bottom:14px;transform:translateX(-50%);z-index:63;display:flex;align-items:center;gap:4px;background:#171717;color:#efefed;padding:5px;font:500 12.5px/1 ${F};border-radius:3px;box-shadow:0 12px 30px -14px rgba(0,0,0,.5);max-width:calc(100vw - 20px);flex-wrap:wrap;justify-content:center}
  .gh-tb button{color:#efefed;padding:8px 12px;border-radius:2px;font:inherit}
  .gh-tb button:hover,.gh-tb button[aria-pressed=true]{background:#333}
  .gh-tb .gh-sep{width:1px;align-self:stretch;background:#3a3a3a;margin:4px 4px}
  .gh-tb .gh-st{color:#9b9b97;font-weight:400;padding:0 8px;white-space:nowrap}
  .gh-tb .gh-pub{background:#efefed;color:#171717}
  .gh-tb .gh-pub:hover{background:#fff}
  .gh-tb .gh-pub[disabled]{opacity:.35;background:#efefed}
  .gh-tb .gh-pub b{display:inline-block;min-width:18px;margin-left:6px;padding:2px 5px;background:#e2552c;color:#fff;border-radius:9px;font-size:11px}
  .gh-menu{position:fixed;z-index:64;background:#efefed;color:#171717;border:1px solid #d2d2ce;box-shadow:0 12px 30px -14px rgba(0,0,0,.45);display:flex;flex-direction:column;min-width:180px;font:13px ${F};padding:4px}
  .gh-menu button{text-align:left;padding:8px 10px;border-radius:2px}
  .gh-menu button:hover{background:#e2e2df}
  .gh-drop{position:fixed;inset:0;z-index:85;background:rgba(10,10,10,.6);display:grid;place-items:center;pointer-events:none;color:#efefed;font:500 22px/1.4 ${F};text-align:center}
  .gh-drop div{border:2px dashed #efefed;padding:40px 60px}
  .gh-drop small{display:block;font-size:13px;font-weight:400;opacity:.8}
  .series:not([hidden]) ~ .gh-tb,.series:not([hidden]) ~ .gh-menu{display:none}
  .gh-tb .gh-plus{display:grid;place-items:center;width:32px;height:30px;font-size:18px;font-weight:400;cursor:pointer;border-radius:2px;background:#e2552c;color:#fff}
  .gh-tb .gh-plus:hover{background:#f0643a}
  .gh-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}
  .gh-tb button[disabled]{opacity:.35}
  .gh-tb .gh-st.warn{color:#f0a37f}
  .gh-drop{inset:auto;top:18px;left:50%;transform:translateX(-50%);background:none;display:block}
  .gh-drop div{background:rgba(23,23,23,.92);border:0;padding:14px 22px;font-size:16px;border-radius:3px}
  li.gh-droptile{outline:3px solid #e2552c;outline-offset:6px}
  @media (max-width:600px){.gh-tb{gap:0;padding:4px}.gh-tb button{padding:8px 9px}.gh-tb .gh-st.hint,.gh-tb .gh-sep{display:none}.gh-tb .gh-st{order:9;width:100%;text-align:center;padding:4px 0 2px}}
  .gh-pv{position:fixed;inset:0;z-index:95;background:#2a2a2a;display:flex;flex-direction:column;font:13px ${F}}
  .gh-pv-bar{display:flex;gap:10px;align-items:center;padding:10px 14px;color:#efefed}
  .gh-pv-bar span{flex:1}
  .gh-pv-bar button{padding:7px 14px;border:1px solid #efefed;border-radius:2px;color:#efefed}
  .gh-pv-bar .pri{background:#efefed;color:#171717}
  .gh-pv-in{flex:1;display:grid;place-items:center;min-height:0;padding:0 14px 14px}
  .gh-pv-in iframe{width:100%;height:100%;border:0;background:#fff}
  .gh-pv-in.phone iframe{width:390px;height:min(844px,100%);border-radius:18px;box-shadow:0 0 0 8px #111}`;
  document.head.append(Object.assign(document.createElement("style"), { textContent: css }));

  const el = (t, a = {}, ...kids) => { const n = document.createElement(t); for (const k in a) { if (k === "text") n.textContent = a[k]; else if (k.startsWith("on")) n.addEventListener(k.slice(2), a[k]); else if (a[k] != null) n.setAttribute(k, a[k]); } kids.flat().forEach(c => c != null && n.append(c)); return n; };
  const gh = async (path, opt = {}) => {
    const r = await fetch(API + path, { ...opt, cache: "no-store", headers: { Accept: "application/vnd.github+json", Authorization: "Bearer " + token, ...(opt.body ? { "Content-Type": "application/json" } : {}) } });
    if (!r.ok) { const t = await r.text().catch(() => ""); throw new Error(`GitHub ${r.status}: ${t.slice(0, 160)}`); }
    const exp = r.headers.get("github-authentication-token-expiration"); if (exp) localStorage.setItem("pf-token-exp", exp);
    return r.status === 204 ? null : r.json();
  };
  const modal = (label, ...kids) => { const m = el("div", { class: "gh-modal" }, el("div", { class: "gh-card", role: "dialog", "aria-modal": "true", "aria-label": label }, ...kids)); m.addEventListener("keydown", e => { if (e.key === "Escape") m.remove(); }); document.body.append(m); return m; };

  // ---------- sign in once with a token ----------
  function askToken(msg) {
    return new Promise(resolve => {
      const tIn = el("input", { type: "password", placeholder: "github_pat_…", autocomplete: "off" });
      const oIn = el("input", { type: "text", placeholder: "GitHub 帳號，例如 hsiuwei", value: owner });
      const rIn = el("input", { type: "text", placeholder: "倉庫名稱，例如 hsiuwei.github.io", value: repo });
      const err = el("p", { class: "gh-err", text: msg || "" });
      const m = modal("連接 GitHub",
        el("h2", { text: "連接 GitHub（這台電腦只需要一次）" }),
        el("ol", {},
          el("li", {}, "打開 ", el("a", { href: "https://github.com/settings/personal-access-tokens/new", target: "_blank", rel: "noopener", text: "GitHub 建立權杖頁" }), "。"),
          el("li", { text: "Token name 隨便取，例如「portfolio」；Expiration 選最長。" }),
          el("li", { text: "Repository access 選「Only select repositories」，選你的網站倉庫。" }),
          el("li", { text: "Permissions → Repository permissions → Contents 改成「Read and write」。" }),
          el("li", { text: "按 Generate token，把那串 github_pat_ 開頭的文字貼在下面。" })),
        oIn, rIn, tIn, err,
        el("div", { class: "gh-row" },
          el("button", { type: "button", text: "取消", onclick: () => { m.remove(); sessionStorage.removeItem("pf-edit"); history.replaceState(null, "", location.pathname + location.hash); location.reload(); resolve(false); } }),
          el("button", { type: "button", class: "pri", text: "連接", onclick: async () => {
            owner = oIn.value.trim(); repo = rIn.value.trim(); token = tIn.value.trim();
            err.textContent = "檢查中…";
            try {
              const r = await gh(`/repos/${owner}/${repo}`);
              if (!r.permissions || !r.permissions.push) throw new Error("這個權杖沒有寫入權限，請確認 Contents 是 Read and write。");
              branch = r.default_branch || "main";
              localStorage.setItem("pf-token", token); localStorage.setItem("pf-owner", owner); localStorage.setItem("pf-repo", repo);
              m.remove(); resolve(true);
            } catch (e) { err.textContent = "連不上：" + e.message; }
          } })));
      (owner && repo ? tIn : oIn).focus();
    });
  }

  // ---------- what has changed since the last publish ----------
  const state = { home: null, covers: {}, tiles: {} };
  const changes = [];                 // short descriptions, newest last
  const uploads = new Map();          // blob URL shown on screen → { path, base64, tpath, tb64 }
  const undoStack = []; let last = null, draftT = 0;
  function markDirty(label) {
    label = label || "其他變更";
    if (last) { undoStack.push(last); if (undoStack.length > 60) undoStack.shift(); }
    if (changes[changes.length - 1] !== label) changes.push(label);
    last = snapshot();
    drawBar(); saveDraftSoon();
  }
  function undoStep() {
    if (!undoStack.length) { drawBar("沒有可以復原的了"); return; }
    const prev = undoStack.pop(); applySnap(prev); last = prev;
    drawBar("已復原上一步"); saveDraftSoon();
  }
  addEventListener("keydown", e => {
    if (!(e.metaKey || e.ctrlKey) || e.key.toLowerCase() !== "z" || e.shiftKey) return;
    const t = e.target; if (t.closest && (t.closest("input,textarea,select,[contenteditable]") || t.isContentEditable)) return;
    if (document.querySelector(".wf,.gh-modal")) return;
    e.preventDefault(); undoStep();
  });
  // ---------- the whole editable state, to step back to or to keep as a draft ----------
  function snapshot() {
    const st = window.Portfolio.st;
    return JSON.parse(JSON.stringify({
      works: st.all.map(p => { const o = { ...p, ...(p._en || {}) }; delete o._en; delete o.empty; return o; }),
      site: st.site, covers: st.covers, tiles: st.tiles, pinned: st.pinned, order: st.order || [], look: st.look, about: st.about, ratio: st.ratio, changes: [...changes]
    }));
  }
  function saveDraftSoon() { clearTimeout(draftT); draftT = setTimeout(saveDraft, 600); }
  async function saveDraft() {
    clearTimeout(draftT);
    if (!changes.length) return idbDel("draft");
    let text = JSON.stringify(snapshot()); const ups = [];
    for (const [url, u] of uploads) if (!u.done && text.includes(url)) { text = text.split(url).join("upload:" + u.path); ups.push({ path: u.path, base64: u.base64, tpath: u.tpath, tb64: u.tb64 }); }
    return idbSet("draft", { snap: text, uploads: ups, ts: Date.now(), n: changes.length });
  }
  async function offerDraft() {
    const d = await idbGet("draft"); if (!d || !d.n) return;
    const when = new Date(d.ts).toLocaleString("zh-TW", { month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" });
    const m = modal("繼續上次的編輯",
      el("h2", { text: "上次還有變更沒發布" }),
      el("p", { text: `${when} 的編輯，有 ${d.n} 項變更還沒發布。要接著用嗎？` }),
      el("div", { class: "gh-row" },
        el("button", { type: "button", text: "丟掉", onclick: () => { m.remove(); idbDel("draft"); } }),
        el("button", { type: "button", class: "pri", text: "接著用", onclick: () => {
          m.remove();
          let text = d.snap;
          (d.uploads || []).forEach(u => { const url = b64Url(u.base64, u.path.endsWith(".mp4") ? "video/mp4" : "image/jpeg"); uploads.set(url, { ...u }); text = text.split("upload:" + u.path).join(url); });
          const sn = JSON.parse(text); applySnap(sn); last = sn; undoStack.length = 0;
          drawBar("已恢復上次的變更");
        } })));
    m.querySelector(".pri").focus();
  }
  addEventListener("beforeunload", () => { if (changes.length) saveDraft(); });   // the draft keeps them; no need to stop the person

  const snap = (obj) => ({ docs: Object.entries(obj).map(([id, v]) => ({ id, data: () => v })) });
  const db = {
    collection: name => ({ get: async () => snap(name === "covers" ? Object.fromEntries(Object.entries(state.covers).map(([k, v]) => [k, { src: v }])) : name === "tiles" ? state.tiles : {}) }),
    doc: path => ({
      get: async () => { if (path === "settings/home") return { exists: !!state.home, data: () => state.home }; return { exists: false, data: () => null }; },
      set: async v => {
        const [col, id] = path.split("/");
        const name = id && window.Portfolio ? (window.Portfolio.st.all.find(p => p.slug === id) || {}).title : "";
        if (col === "settings") { state.home = v; markDirty("首頁排序與版面"); }
        else if (col === "covers") { if (v && v.src) state.covers[id] = v.src; else delete state.covers[id]; markDirty(`封面：${name || id}`); }
        else if (col === "tiles") { state.tiles[id] = v; markDirty(`縮圖裁切：${name || id}`); }
      }
    })
  };
  function seed() {
    const P = window.Portfolio;
    P.st.all.forEach(p => { if (p.cover) state.covers[p.slug] = p.cover; if (p.tile) state.tiles[p.slug] = { ...p.tile }; });
    state.home = { ratio: P.st.ratio, pinned: [...P.st.pinned], order: [...(P.st.order || [])], look: { ...P.st.look }, about: { ...P.st.about } };
  }

  // ---------- the toolbar ----------
  let bar = null, tools = {};
  const say = t => { const s = bar && bar.querySelector(".gh-st"); if (s) s.textContent = t; };
  function drawBar(msg) {
    if (!bar) { bar = el("div", { class: "gh-tb", role: "toolbar", "aria-label": "編輯工具" }); document.body.append(bar); }
    const n = changes.length, T = tools;
    const btn = (text, fn, pressed) => el("button", { type: "button", text, "aria-pressed": pressed == null ? null : String(!!pressed), onclick: fn });
    const exp = Date.parse((localStorage.getItem("pf-token-exp") || "").replace(" UTC", "Z").replace(" ", "T"));
    const days = exp ? Math.ceil((exp - Date.now()) / 864e5) : 999;
    const hint = days <= 30 ? `GitHub 權杖 ${Math.max(0, days)} 天後到期，請用「⋯ → 重新連接 GitHub」換新的` : "把圖片拖進來新增作品，拖到縮圖上就加進那件";
    const pick = el("input", { type: "file", accept: "image/*,video/mp4", multiple: "", style: "display:none" });
    pick.addEventListener("change", () => { const fs = [...pick.files].filter(okFile).sort(natural); if (fs.length) newWorkFrom(fs, ""); });
    bar.replaceChildren(
      el("label", { class: "gh-plus", title: "新增作品（選圖片）" }, el("span", { "aria-hidden": "true", text: "＋" }), el("span", { class: "gh-sr", text: "新增作品" }), pick),
      btn("作品", () => T.openWorks && T.openWorks()),
      btn("版面", () => { T.toggleLayout && T.toggleLayout(); drawBar(); }, T.layoutOpen && T.layoutOpen()),
      btn("文字", () => T.editSite && T.editSite()),
      el("span", { class: "gh-sep" }),
      el("button", { type: "button", "aria-label": "復原上一步（Ctrl+Z）", title: "復原上一步（Ctrl+Z）", text: "↶", disabled: undoStack.length ? null : "", onclick: undoStep }),
      el("button", { type: "button", text: "預覽", title: "看訪客會看到的樣子（包含還沒發布的變更）", onclick: openPreview }),
      el("span", { class: "gh-sep" }),
      el("span", { class: "gh-st" + (days <= 30 && !msg && !n ? " warn" : !msg && !n ? " hint" : ""), role: "status", "aria-live": "polite", text: msg || (n ? `${n} 項變更還沒發布` : hint) }),
      el("button", { type: "button", class: "gh-pub", disabled: n ? null : "", onclick: confirmPublish }, "發布", n ? el("b", { text: String(n) }) : null),
      el("button", { type: "button", "aria-label": "更多", "aria-haspopup": "menu", text: "⋯", onclick: e => openMenu(e.currentTarget) }));
  }
  function openMenu(anchor) {
    document.querySelector(".gh-menu")?.remove();
    const r = anchor.getBoundingClientRect();
    const m = el("div", { class: "gh-menu", role: "menu" },
      el("button", { type: "button", role: "menuitem", text: "退回上一次發布前", onclick: () => { m.remove(); undoLast(); } }),
      el("button", { type: "button", role: "menuitem", text: "重新連接 GitHub", onclick: () => { m.remove(); askToken(); } }),
      el("button", { type: "button", role: "menuitem", text: "離開編輯模式", onclick: () => { m.remove(); if (changes.length && !confirm("還有變更沒發布，確定離開？")) return; changes.length = 0; idbDel("draft"); sessionStorage.removeItem("pf-edit"); location.href = location.pathname; } }));
    document.body.append(m);
    m.style.left = Math.min(innerWidth - 200, r.right - 180) + "px"; m.style.bottom = (innerHeight - r.top + 8) + "px";
    setTimeout(() => document.addEventListener("click", function off(ev) { if (!m.contains(ev.target)) { m.remove(); document.removeEventListener("click", off); } }), 0);
    m.querySelector("button").focus();
  }

  // ---------- publish ----------
  function confirmPublish() {
    if (!changes.length) return;
    const counts = new Map(); changes.forEach(c => counts.set(c, (counts.get(c) || 0) + 1));
    const m = modal("確認發布",
      el("h2", { text: `發布 ${changes.length} 項變更` }),
      el("ul", {}, [...counts.keys()].map(c => el("li", { text: c }))),
      el("p", { class: "muted", text: "發布後大約 1 分鐘，網站就會換成新版本。改錯了可以用「⋯ → 退回上一次發布前」復原。" }),
      el("div", { class: "gh-row" },
        el("button", { type: "button", text: "再檢查一下", onclick: () => m.remove() }),
        el("button", { type: "button", class: "pri", text: "確定發布", onclick: () => { m.remove(); publish(); } })));
    m.querySelector(".pri").focus();
  }
  const realPath = src => (uploads.has(src) ? uploads.get(src).path : src);
  function buildFiles() {
    const P = window.Portfolio, st = P.st;
    const pins = st.pinned, order = st.order || [];
    const works = st.all.map(p => {
      const o = { ...p, ...(p._en || {}) };   // save the English originals, not the words on screen
      delete o.empty; delete o._en;
      if (!o.hidden) delete o.hidden;
      o.media = (p.media || []).map(m => { const c = { ...m }; if (c.src) c.src = realPath(c.src); if (c.v) c.v = realPath(c.v); if (c.poster && !c.poster.startsWith("https://i.ytimg.com/")) c.poster = realPath(c.poster); return c; });
      o.process = (p.process || []).map(m => ({ ...m, src: realPath(m.src) }));
      const cv = st.covers[p.slug]; if (cv) o.cover = realPath(cv); else delete o.cover;
      const t = st.tiles[p.slug]; if (t) o.tile = { fit: t.fit, size: t.size ?? 100, zoom: t.zoom ?? 100, pos: t.pos || "50% 50%" }; else delete o.tile;
      o.pin = pins.includes(p.slug) ? pins.indexOf(p.slug) + 1 : 0;
      o.order = order.includes(p.slug) ? order.indexOf(p.slug) + 1 : 0;
      return o;
    });
    const site = JSON.parse(JSON.stringify(st.site));
    site.home = { ratio: st.ratio, pinned: [], order: [], look: { ...st.look }, about: { ...st.about } };
    return { works, site };
  }
  async function commitFiles(message, tree) {
    const ref = await gh(`/repos/${owner}/${repo}/git/ref/heads/${branch}`);
    const base = await gh(`/repos/${owner}/${repo}/git/commits/${ref.object.sha}`);
    const t = await gh(`/repos/${owner}/${repo}/git/trees`, { method: "POST", body: JSON.stringify({ base_tree: base.tree.sha, tree }) });
    const c = await gh(`/repos/${owner}/${repo}/git/commits`, { method: "POST", body: JSON.stringify({ message, tree: t.sha, parents: [ref.object.sha] }) });
    await gh(`/repos/${owner}/${repo}/git/refs/heads/${branch}`, { method: "PATCH", body: JSON.stringify({ sha: c.sha }) });
  }
  let busy = false;
  async function publish() {
    if (busy) return; busy = true;
    try {
      drawBar("發布中…");
      const { works, site } = buildFiles();
      const wText = JSON.stringify(works, null, 1), sText = JSON.stringify(site, null, 1);
      const tree = [
        { path: "content/works.json", mode: "100644", type: "blob", content: wText },
        { path: "content/site.json", mode: "100644", type: "blob", content: sText }
      ];
      const used = wText;
      const todo = [...uploads.values()].filter(u => used.includes(u.path) && !u.done);
      let k = 0;
      for (const u of todo) {
        drawBar(`上傳圖片 ${++k} / ${todo.length}…`);
        const b = await gh(`/repos/${owner}/${repo}/git/blobs`, { method: "POST", body: JSON.stringify({ content: u.base64, encoding: "base64" }) });
        tree.push({ path: u.path, mode: "100644", type: "blob", sha: b.sha });
        if (u.tb64) { const b2 = await gh(`/repos/${owner}/${repo}/git/blobs`, { method: "POST", body: JSON.stringify({ content: u.tb64, encoding: "base64" }) }); tree.push({ path: u.tpath, mode: "100644", type: "blob", sha: b2.sha }); }
      }
      drawBar("儲存中…");
      await commitFiles("Update from edit mode: " + changes.slice(0, 6).join("; ").slice(0, 200), tree);
      todo.forEach(u => (u.done = true));
      changes.length = 0; undoStack.length = 0; last = snapshot(); idbDel("draft");
      waitLive(wText, "已發布");
    } catch (e) {
      if (/401|403/.test(e.message)) { localStorage.removeItem("pf-token"); drawBar("權杖失效，請重新連接"); setTimeout(() => askToken("權杖過期或沒有權限，請重新貼一次。"), 400); }
      else drawBar("沒有發布成功：" + e.message.slice(0, 80) + "（變更還在，可以再按一次發布）");
    } finally { busy = false; }
  }
  // watch the live site until it serves what was just published
  function waitLive(wText, what, then) {
    const want = JSON.stringify(JSON.parse(wText)), t0 = Date.now();
    const tick = async () => {
      const s = Math.round((Date.now() - t0) / 1000);
      try {
        const r = await fetch("content/works.json?live=" + Date.now(), { cache: "no-store" });
        if (r.ok && JSON.stringify(await r.json()) === want) { drawBar(`${what}，網站已經更新 ✓`); setTimeout(() => drawBar(), 8000); then && then(); return; }
      } catch (e) {}
      if (s > 300) { drawBar(`${what}。網站應該已經更新，重新整理看看`); return; }
      drawBar(`${what}，網站更新中…（${s} 秒）`);
      setTimeout(tick, 6000);
    };
    tick();
  }

  // ---------- undo: put the words and settings back to how they were before the last publish ----------
  async function undoLast() {
    try {
      drawBar("讀取上一次發布…");
      const list = await gh(`/repos/${owner}/${repo}/commits?path=content/works.json&sha=${branch}&per_page=1`);
      const last = list && list[0]; if (!last || !last.parents || !last.parents.length) { drawBar("找不到可以退回的版本"); return; }
      const when = new Date(last.commit.author.date).toLocaleString("zh-TW", { month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" });
      const ok = await new Promise(res => {
        const m = modal("退回上一次發布前",
          el("h2", { text: "退回上一次發布前？" }),
          el("p", { text: `會取消 ${when} 的那次更新：` }),
          el("p", { class: "muted", text: last.commit.message.replace(/^Update from edit mode:?\s*/, "") || "（沒有說明）" }),
          changes.length ? el("p", { class: "gh-err", text: `你現在還沒發布的 ${changes.length} 項變更也會一起丟掉。` }) : null,
          el("div", { class: "gh-row" }, el("button", { type: "button", text: "取消", onclick: () => { m.remove(); res(false); } }), el("button", { type: "button", class: "pri warn", text: "退回", onclick: () => { m.remove(); res(true); } })));
      });
      if (!ok) { drawBar(); return; }
      drawBar("退回中…");
      const prev = last.parents[0].sha, tree = [];
      for (const f of ["content/works.json", "content/site.json"]) {
        const c = await gh(`/repos/${owner}/${repo}/contents/${f}?ref=${prev}`);
        tree.push({ path: f, mode: "100644", type: "blob", sha: c.sha });
        if (f.endsWith("works.json")) var wText = decodeURIComponent(escape(atob(c.content.replace(/\n/g, ""))));
      }
      await commitFiles("Undo the last update from edit mode", tree);
      changes.length = 0; idbDel("draft");
      waitLive(wText, "已退回", () => setTimeout(() => location.reload(), 1500));
    } catch (e) { drawBar("沒有退回成功：" + e.message.slice(0, 80)); }
  }

  // ---------- pictures: shrunk in the browser, with a small copy for thumbnails ----------
  const toB64 = blob => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(",")[1]); r.onerror = rej; r.readAsDataURL(blob); });
  async function jpeg(bmp, max, q) {
    const s = Math.min(1, max / Math.max(bmp.width, bmp.height));
    const cv = Object.assign(document.createElement("canvas"), { width: Math.round(bmp.width * s), height: Math.round(bmp.height * s) });
    const g = cv.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, cv.width, cv.height); g.drawImage(bmp, 0, 0, cv.width, cv.height);
    return { blob: await new Promise(r => cv.toBlob(r, "image/jpeg", q)), w: cv.width, h: cv.height };
  }
  async function addImage(file, base) {
    const isVideo = /^video\//.test(file.type) || /\.mp4$/i.test(file.name);
    const stamp = Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
    const safe = String(base || "work").replace(/[^\w-]/g, "") || "work";
    if (isVideo) {
      if (file.size > 45 * 1024 * 1024) throw new Error("影片超過 45MB，建議上傳到 YouTube 再貼網址");
      const url = URL.createObjectURL(file), path = `vid/${safe}-${stamp}.mp4`;
      uploads.set(url, { path, base64: await toB64(file) }); return { v: url };
    }
    const bmp = await createImageBitmap(file);
    const big = await jpeg(bmp, 2400, .86), small = await jpeg(bmp, 900, .78);
    const url = URL.createObjectURL(big.blob), name = `${safe}-${stamp}.jpg`;
    uploads.set(url, { path: `img/${name}`, base64: await toB64(big.blob), tpath: `img/t/${name}`, tb64: await toB64(small.blob) });
    return { src: url, w: big.w, h: big.h };
  }

  // ---------- drop pictures or a folder anywhere to make a new work ----------
  const natural = (a, b) => a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: "base" });
  const okFile = f => /^image\//.test(f.type) || /\.(jpe?g|png|webp|gif|mp4)$/i.test(f.name);
  async function filesFrom(dt) {
    const out = []; let folder = "";
    const items = [...(dt.items || [])].map(i => i.webkitGetAsEntry && i.webkitGetAsEntry()).filter(Boolean);
    const readDir = d => new Promise(res => { const r = d.createReader(), all = []; const more = () => r.readEntries(es => { if (!es.length) return res(all); all.push(...es); more(); }, () => res(all)); more(); });
    const walk = async (e, depth) => {
      if (e.isFile) { const f = await new Promise(r => e.file(r, () => r(null))); if (f && okFile(f)) out.push(f); }
      else if (e.isDirectory && depth < 2) { if (!folder) folder = e.name; for (const c of await readDir(e)) await walk(c, depth + 1); }
    };
    if (items.length) for (const e of items) await walk(e, 0);
    else out.push(...[...dt.files].filter(okFile));
    return { files: out.sort(natural), folder };
  }
  let dropLayer = null, dragDepth = 0;
  const hasFiles = e => e.dataTransfer && [...(e.dataTransfer.types || [])].includes("Files");
  const formOpen = () => document.querySelector(".wf");   // the work form takes its own drops
  addEventListener("dragenter", e => { if (!hasFiles(e) || formOpen()) return; dragDepth++; if (!dropLayer) { dropLayer = el("div", { class: "gh-drop" }, el("div", {}, el("span", { text: "放開，新增一件作品" }), el("small", { text: "放在空白處＝新增作品（資料夾名稱會當標題）；放在某張縮圖上＝加進那件作品" }))); document.body.append(dropLayer); } });
  addEventListener("dragleave", e => { if (!hasFiles(e) || formOpen()) return; if (--dragDepth <= 0) { dragDepth = 0; dropLayer?.remove(); dropLayer = null; } });
  const tileAt = e => { const li = e.target.closest && e.target.closest("#gridWork > li, #gridPersonal > li"); const a = li && li.querySelector("a.tile"); const m = a && a.getAttribute("href").match(/^#s-(.+)-\d+$/); return m ? { li, slug: m[1] } : null; };
  let overTile = null;
  addEventListener("dragover", e => {
    if (!hasFiles(e) || formOpen()) return; e.preventDefault();
    const t = tileAt(e), li = t && t.li;
    if (li !== overTile) {
      overTile?.classList.remove("gh-droptile"); overTile = li; li?.classList.add("gh-droptile");
      const p = t && window.Portfolio.st.all.find(x => x.slug === t.slug);
      if (dropLayer) dropLayer.firstChild.firstChild.textContent = p ? `放開，加到「${p.title}」` : "放開，新增一件作品";
    }
  });
  addEventListener("drop", async e => {
    if (!hasFiles(e) || formOpen()) return;
    e.preventDefault(); dragDepth = 0; dropLayer?.remove(); dropLayer = null; overTile?.classList.remove("gh-droptile"); overTile = null;
    if (!window.Portfolio || !tools.ready) return;
    const t = tileAt(e);
    const { files, folder } = await filesFrom(e.dataTransfer);
    if (!files.length) { drawBar("沒有找到圖片或 mp4"); return; }
    if (t) addToWork(t.slug, files); else newWorkFrom(files, folder);
  });
  async function addToWork(slug, files) {
    const P = window.Portfolio, p = P.st.all.find(x => x.slug === slug); if (!p) return;
    for (let i = 0; i < files.length; i++) {
      drawBar(`加入圖片 ${i + 1} / ${files.length}…`);
      try { p.media.push(await addImage(files[i], slug)); } catch (x) { drawBar(files[i].name + "：" + x.message); }
    }
    p.empty = !p.media.length; P.rerender();
    markDirty(`加入圖片：${(p._en && p._en.title) || p.title}`);
    tools.flash && tools.flash(slug);
  }
  function newWorkFrom(files, folder) {
    const P = window.Portfolio;
    const guess = folder || files[0].name.replace(/\.[^.]+$/, "").replace(/[-_ ]?\d+$/, "") || "";
    let tier = P.st.mode === "personal" ? "personal" : "index";
    const title = el("input", { type: "text", value: guess, placeholder: "標題" });
    const seg = el("div", { class: "gh-seg", role: "group", "aria-label": "放在哪一邊" });
    const drawSeg = () => seg.replaceChildren(...[["index", "Work（商業）"], ["personal", "Personal（個人）"]].map(([v, t]) => el("button", { type: "button", "aria-pressed": String(tier === v), text: t, onclick: () => { tier = v; drawSeg(); } })));
    drawSeg();
    const strip = el("div", { class: "gh-files" }, files.slice(0, 30).map(f => /^image\//.test(f.type) ? el("img", { src: URL.createObjectURL(f), alt: "" }) : el("span", { text: "影片" })));
    const err = el("p", { class: "gh-err" });
    const m = modal("新增作品",
      el("h2", { text: `新增作品：${files.length} 個檔案` }),
      strip,
      el("p", { class: "muted", text: "照檔名順序排列，第一張是封面，之後都可以再改。" }),
      title, seg, err,
      el("div", { class: "gh-row" },
        el("button", { type: "button", text: "取消", onclick: () => m.remove() }),
        el("button", { type: "button", class: "pri", text: "建立", onclick: async ev => {
          const name = title.value.trim(); if (!name) { err.textContent = "請填標題"; title.focus(); return; }
          ev.currentTarget.disabled = true;
          const slug = tools.slugify(tier === "personal" ? "no-" + name : name);
          const media = [];
          for (let i = 0; i < files.length; i++) {
            err.textContent = `處理圖片 ${i + 1} / ${files.length}…`;
            try { media.push(await addImage(files[i], slug)); } catch (x) { err.textContent = files[i].name + "：" + x.message; }
          }
          const w = { slug, title: name, client: "", year: String(new Date().getFullYear()), cat: "", role: "", desc: "", tier, media, process: [] };
          if (tier === "personal") Object.assign(w, { client: "Personal", client_zh: "個人作品", client_ja: "パーソナル", cat: "Personal", role: "Personal work", role_zh: "個人作品", role_ja: "パーソナルワーク" });
          w.empty = !media.length;
          P.st.all.unshift(w); P.applyLang(P.st.lang); P.rerender();
          markDirty(`新增作品：${name}`);
          m.remove();
          if (P.st.mode !== (tier === "personal" ? "personal" : "work")) location.hash = tier === "personal" ? "#personal" : "#work";
          tools.flash && tools.flash(slug);
          if (tier !== "personal") tools.editWork && tools.editWork(w, true);   // commissioned work: fill in client and role
        } })));
    title.focus(); title.select();
  }

  // ---------- visitor preview: an iframe of the site with the unpublished changes, at desktop or phone size ----------
  async function openPreview() {
    await saveDraft();
    let phone = false;
    const frame = el("iframe", { src: location.pathname + "?pfpreview=" + Date.now() + (location.hash || "#work"), title: "訪客看到的樣子" });
    const sizeBtn = el("button", { type: "button" });
    const size = () => { sizeBtn.textContent = phone ? "改成電腦尺寸" : "改成手機尺寸"; wrap.classList.toggle("phone", phone); };
    sizeBtn.addEventListener("click", () => { phone = !phone; size(); });
    const close = () => ov.remove();
    const wrap = el("div", { class: "gh-pv-in" }, frame);
    const ov = el("div", { class: "gh-pv", role: "dialog", "aria-modal": "true", "aria-label": "預覽" },
      el("div", { class: "gh-pv-bar" }, el("span", { text: changes.length ? `訪客看到的樣子（含 ${changes.length} 項還沒發布的變更）` : "訪客看到的樣子" }), sizeBtn, el("button", { type: "button", class: "pri", text: "結束預覽", onclick: close })),
      wrap);
    ov.addEventListener("keydown", e => { if (e.key === "Escape") close(); });
    size(); document.body.append(ov); ov.querySelector(".pri").focus();
  }
  function applySnap(sn) {
    const P = window.Portfolio, st = P.st;
    const put = (obj, v) => { Object.keys(obj).forEach(k => delete obj[k]); Object.assign(obj, JSON.parse(JSON.stringify(v || {}))); };
    st.all = sn.works.map(p => ({ ...p, media: p.media || [], process: p.process || [], empty: !(p.media || []).length }));
    put(st.covers, sn.covers); put(st.tiles, sn.tiles); put(st.look, sn.look); put(st.about, sn.about); put(st.site, sn.site);
    st.pinned.splice(0, st.pinned.length, ...(sn.pinned || [])); st.order = [...(sn.order || [])]; st.ratio = sn.ratio || st.ratio;
    if (sn.changes) changes.splice(0, changes.length, ...sn.changes);
    P.applyLang(st.lang); P.applyTheme(); P.applyAbout && P.applyAbout(); P.rerender();
  }

  window.GHEdit = { addImage, changed: markDirty, tools, drawBar, filesFrom, ready: () => { last = snapshot(); offerDraft(); } };

  // the editor asks for its database through the same door as in the preview
  window.claude = {
    use: async () => {
      await new Promise(r => (window.Portfolio && window.Portfolio.st.all.length ? r() : document.addEventListener("portfolio:ready", r, { once: true })));
      if (!token || !owner || !repo) { if (!(await askToken())) return null; }
      else {
        try { const r = await gh(`/repos/${owner}/${repo}`); branch = r.default_branch || "main"; }
        catch (e) { if (!(await askToken("之前的權杖失效了，請重新貼一次。"))) return null; }
      }
      seed(); drawBar();
      return db;
    }
  };
})();
