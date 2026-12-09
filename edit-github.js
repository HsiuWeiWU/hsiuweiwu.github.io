// Edit mode for the live site: open the site with ?edit on your own computer.
// Your changes are kept in this browser until you press 發布 (Publish); then they are saved to GitHub as one update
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
  if (q.has("edit")) sessionStorage.setItem("pf-edit", "1");
  if (q.has("noedit")) sessionStorage.removeItem("pf-edit");
  if (sessionStorage.getItem("pf-edit") !== "1") return;

  // which repository: user.github.io → owner "user", repo "user.github.io"; can be overridden once and remembered
  const host = location.hostname;
  let owner = localStorage.getItem("pf-owner") || (host.endsWith(".github.io") ? host.split(".")[0] : "");
  let repo = localStorage.getItem("pf-repo") || (host.endsWith(".github.io") ? host : "");
  let branch = "main";
  const API = "https://api.github.com";
  let token = localStorage.getItem("pf-token") || "";

  const css = `
  .gh-modal{position:fixed;inset:0;z-index:90;background:rgba(10,10,10,.55);display:grid;place-items:center;font:13px/1.5 Geist,"Noto Sans TC",sans-serif;color:#171717}
  .gh-card{background:#efefed;width:min(520px,92vw);padding:22px 24px;display:flex;flex-direction:column;gap:12px;border-radius:2px}
  .gh-card h2{font-size:16px;font-weight:500}
  .gh-card ol{padding-left:18px;color:#444}
  .gh-card li{margin-bottom:4px}
  .gh-card a{text-decoration:underline;text-underline-offset:2px}
  .gh-card input{font:inherit;padding:8px 10px;border:1px solid #c9c9c5;background:#fff;width:100%}
  .gh-row{display:flex;gap:8px;justify-content:flex-end}
  .gh-row button{padding:7px 14px;border:1px solid #171717;border-radius:2px}
  .gh-row .pri{background:#171717;color:#efefed}
  .gh-err{color:#b3261e}
  .gh-bar{position:fixed;left:14px;bottom:14px;z-index:63;display:flex;align-items:center;gap:10px;background:#171717;color:#efefed;padding:8px 10px 8px 14px;font:500 12.5px Geist,"Noto Sans TC",sans-serif;border-radius:2px}
  .gh-bar button{background:#efefed;color:#171717;padding:5px 12px;border-radius:2px;font:inherit}
  .gh-bar button[disabled]{opacity:.4}
  .gh-bar .gh-out{background:none;color:#9b9b97;padding:5px 4px;text-decoration:underline;text-underline-offset:2px}
  .series:not([hidden]) ~ .gh-bar{display:none}`;
  document.head.append(Object.assign(document.createElement("style"), { textContent: css }));

  const el = (t, a = {}, ...kids) => { const n = document.createElement(t); for (const k in a) { if (k === "text") n.textContent = a[k]; else if (k.startsWith("on")) n.addEventListener(k.slice(2), a[k]); else if (a[k] != null) n.setAttribute(k, a[k]); } kids.flat().forEach(c => c != null && n.append(c)); return n; };
  const gh = async (path, opt = {}) => {
    const r = await fetch(API + path, { ...opt, headers: { Accept: "application/vnd.github+json", Authorization: "Bearer " + token, ...(opt.body ? { "Content-Type": "application/json" } : {}) } });
    if (!r.ok) { const t = await r.text().catch(() => ""); throw new Error(`GitHub ${r.status}: ${t.slice(0, 160)}`); }
    return r.status === 204 ? null : r.json();
  };

  // ---------- sign in once with a token ----------
  function askToken(msg) {
    return new Promise(resolve => {
      const tIn = el("input", { type: "password", placeholder: "github_pat_…", autocomplete: "off" });
      const oIn = el("input", { type: "text", placeholder: "GitHub 帳號，例如 hsiuwei", value: owner });
      const rIn = el("input", { type: "text", placeholder: "倉庫名稱，例如 hsiuwei.github.io", value: repo });
      const err = el("p", { class: "gh-err", text: msg || "" });
      const m = el("div", { class: "gh-modal" }, el("div", { class: "gh-card", role: "dialog", "aria-modal": "true", "aria-label": "連接 GitHub" },
        el("h2", { text: "連接 GitHub（只需要一次）" }),
        el("ol", {},
          el("li", {}, "打開 ", el("a", { href: "https://github.com/settings/personal-access-tokens/new", target: "_blank", rel: "noopener", text: "GitHub 建立權杖頁" }), "。"),
          el("li", { text: "Token name 隨便取，例如「portfolio」；Expiration 選最長。" }),
          el("li", { text: "Repository access 選「Only select repositories」，選你的網站倉庫。" }),
          el("li", { text: "Permissions → Repository permissions → Contents 改成「Read and write」。" }),
          el("li", { text: "按 Generate token，把那串 github_pat_ 開頭的文字貼在下面。" })),
        oIn, rIn, tIn, err,
        el("div", { class: "gh-row" },
          el("button", { type: "button", text: "取消", onclick: () => { m.remove(); sessionStorage.removeItem("pf-edit"); history.replaceState(null, "", location.pathname + location.hash); resolve(false); } }),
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
          } }))));
      document.body.append(m); (owner && repo ? tIn : oIn).focus();
    });
  }

  // ---------- an in-memory stand-in for the preview's database ----------
  const state = { home: null, covers: {}, tiles: {}, dirty: 0 };
  const uploads = new Map();   // blob URL shown on screen → { path, base64 }
  let bar = null;
  function markDirty() { state.dirty++; drawBar(); }
  function drawBar() {
    if (!bar) {
      bar = el("div", { class: "gh-bar", role: "status", "aria-live": "polite" });
      document.body.append(bar);
    }
    const n = state.dirty;
    bar.replaceChildren(
      el("span", { text: n ? `編輯模式・${n} 項變更還沒發布` : "編輯模式・沒有未發布的變更" }),
      el("button", { type: "button", text: "發布", disabled: n ? null : "", onclick: publish }),
      el("button", { type: "button", class: "gh-out", text: "離開編輯", onclick: () => { if (state.dirty && !confirmLeave()) return; sessionStorage.removeItem("pf-edit"); location.href = location.pathname; } }));
  }
  const confirmLeave = () => window.confirm("還有變更沒發布，確定離開？");
  addEventListener("beforeunload", e => { if (state.dirty) { e.preventDefault(); e.returnValue = ""; } });

  const snap = (obj) => ({ docs: Object.entries(obj).map(([id, v]) => ({ id, data: () => v })) });
  const db = {
    collection: name => ({ get: async () => snap(name === "covers" ? Object.fromEntries(Object.entries(state.covers).map(([k, v]) => [k, { src: v }])) : name === "tiles" ? state.tiles : {}) }),
    doc: path => ({
      get: async () => { if (path === "settings/home") return { exists: !!state.home, data: () => state.home }; return { exists: false, data: () => null }; },
      set: async v => {
        const [col, id] = path.split("/");
        if (col === "settings") state.home = v;
        else if (col === "covers") { if (v && v.src) state.covers[id] = v.src; else delete state.covers[id]; }
        else if (col === "tiles") state.tiles[id] = v;
        markDirty();
      }
    })
  };

  // what the site loaded is the starting point
  function seed() {
    const P = window.Portfolio;
    P.st.all.forEach(p => { if (p.cover) state.covers[p.slug] = p.cover; if (p.tile) state.tiles[p.slug] = { ...p.tile }; });
    state.home = { ratio: P.st.ratio, pinned: [...P.st.pinned], order: [...(P.st.order || [])], look: { ...P.st.look }, about: { ...P.st.about } };
  }

  // ---------- publish: one commit with both content files and any new pictures ----------
  const realPath = src => (uploads.has(src) ? uploads.get(src).path : src);
  function buildFiles() {
    const P = window.Portfolio, st = P.st;
    const pins = st.pinned, order = st.order || [];
    const works = st.all.map(p => {
      const o = { ...p, ...(p._en || {}) };   // save the English originals, not the words on screen
      delete o.empty; delete o._en;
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
  async function publish() {
    const btn = bar.querySelector("button"); btn.disabled = true;
    const say = t => (bar.firstChild.textContent = t);
    try {
      say("發布中…");
      const { works, site } = buildFiles();
      const ref = await gh(`/repos/${owner}/${repo}/git/ref/heads/${branch}`);
      const base = await gh(`/repos/${owner}/${repo}/git/commits/${ref.object.sha}`);
      const tree = [
        { path: "content/works.json", mode: "100644", type: "blob", content: JSON.stringify(works, null, 1) },
        { path: "content/site.json", mode: "100644", type: "blob", content: JSON.stringify(site, null, 1) }
      ];
      // pictures added in this session that are still used
      const used = JSON.stringify(works);
      let k = 0;
      for (const [, u] of uploads) {
        if (!used.includes(u.path) || u.done) continue;
        say(`上傳圖片 ${++k}…`);
        const b = await gh(`/repos/${owner}/${repo}/git/blobs`, { method: "POST", body: JSON.stringify({ content: u.base64, encoding: "base64" }) });
        tree.push({ path: u.path, mode: "100644", type: "blob", sha: b.sha });
      }
      const t = await gh(`/repos/${owner}/${repo}/git/trees`, { method: "POST", body: JSON.stringify({ base_tree: base.tree.sha, tree }) });
      const c = await gh(`/repos/${owner}/${repo}/git/commits`, { method: "POST", body: JSON.stringify({ message: "Update from edit mode", tree: t.sha, parents: [ref.object.sha] }) });
      await gh(`/repos/${owner}/${repo}/git/refs/heads/${branch}`, { method: "PATCH", body: JSON.stringify({ sha: c.sha }) });
      for (const [, u] of uploads) if (used.includes(u.path)) u.done = true;
      state.dirty = 0; drawBar();
      say("已發布，大約 1 分鐘後網站就會更新");
      setTimeout(drawBar, 6000);
    } catch (e) {
      if (/401|403/.test(e.message)) { localStorage.removeItem("pf-token"); say("權杖失效，請重新連接"); setTimeout(() => askToken("權杖過期或沒有權限，請重新貼一次。"), 400); }
      else say("沒有發布成功：" + e.message);
      btn.disabled = false;
    }
  }

  // ---------- helpers the editor uses to add pictures ----------
  // pictures are shrunk in the browser (longest side 2400px, JPEG) before they are uploaded
  async function addImage(file, base) {
    const isVideo = /^video\//.test(file.type);
    const stamp = Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
    if (isVideo) {
      if (file.size > 45 * 1024 * 1024) throw new Error("影片超過 45MB，建議上傳到 YouTube 再貼網址");
      const b64 = await toB64(file);
      const url = URL.createObjectURL(file), path = `vid/${base}-${stamp}.mp4`;
      uploads.set(url, { path, base64: b64 }); return { v: url };
    }
    const bmp = await createImageBitmap(file);
    const s = Math.min(1, 2400 / Math.max(bmp.width, bmp.height));
    const cv = Object.assign(document.createElement("canvas"), { width: Math.round(bmp.width * s), height: Math.round(bmp.height * s) });
    const g = cv.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, cv.width, cv.height); g.drawImage(bmp, 0, 0, cv.width, cv.height);
    const blob = await new Promise(r => cv.toBlob(r, "image/jpeg", .82));
    const url = URL.createObjectURL(blob), path = `img/${base}-${stamp}.jpg`;
    uploads.set(url, { path, base64: await toB64(blob) });
    return { src: url, w: cv.width, h: cv.height };
  }
  const toB64 = blob => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(",")[1]); r.onerror = rej; r.readAsDataURL(blob); });

  window.GHEdit = { addImage, changed: markDirty };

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
