(() => {
  const $ = s => document.querySelector(s);
  const el = (t, a = {}, ...kids) => {
    const n = document.createElement(t);
    for (const [k, v] of Object.entries(a)) {
      if (v == null || v === false) continue;
      if (k === "class") n.className = v; else if (k === "text") n.textContent = v;
      else if (k.startsWith("on")) n.addEventListener(k.slice(2), v); else n.setAttribute(k, v === true ? "" : v);
    }
    kids.flat().forEach(c => c != null && c !== false && n.append(c));
    return n;
  };
  const pad = n => String(n).padStart(2, "0");
  const st = { all: [], site: {}, covers: {}, lang: "en", pinned: [], order: [], tiles: {}, about: { selected: false, services: false, experience: false, clients: false, education: false, tools: false }, ratio: "4/5", look: { blur: 16, gray: 100, veil: 34, cols: 7, gapx: 26, gapy: 64, bgWork: "#efefed", bgPersonal: "#1d1a17", glowWork: "#9cc4f2", glowPersonal: "#c8763c", glowA: 70, glowS: 70, ghosts: 2, gShift: 6, gHue: -108, gDim: 45, gFade: 40, gSoft: 14, sweepY: 100 }, mode: "work", book: null };

  // ---------- languages ----------
  const T = {
    en: { skip: "Skip to content", home: "Home", index: "Index", about: "About", descWork: "Commissioned work for fashion labels, magazines, musicians and broadcasters.", descPersonal: "Self-initiated renders, numbered in the order they were made.", selected: "Selected clients", services: "What I do", experience: "Experience", clients: "Clients", education: "Education", tools: "Tools", close: "Close", client: "Client", role: "Role", category: "Category", next: "Next series", process: "Process", film: "Film", copied: "Copied", copyHint: "Select and copy: ", contact: "For commissions, visual projects or exhibitions, email me directly." },
    zh: { skip: "跳到內容", home: "首頁", index: "索引", about: "關於", descWork: "為時尚品牌、雜誌、音樂人與電視台打造的委託作品。", descPersonal: "自主創作的渲染作品，依完成順序編號。", selected: "精選客戶", services: "服務項目", experience: "經歷", clients: "合作客戶", education: "學歷", tools: "工具", close: "關閉", client: "客戶", role: "負責項目", category: "類別", next: "下一個系列", process: "製作過程", film: "影片", copied: "已複製", copyHint: "請選取複製：", contact: "商業委託、視覺專案或展覽邀約，歡迎直接來信。" },
    ja: { skip: "本文へ移動", home: "ホーム", index: "インデックス", about: "プロフィール", descWork: "ファッションブランドや雑誌、ミュージシャン、放送局から依頼を受けた作品。", descPersonal: "自主制作のレンダリング作品。番号は制作順です。", selected: "主なクライアント", services: "業務内容", experience: "経歴", clients: "クライアント", education: "学歴", tools: "ツール", close: "閉じる", client: "クライアント", role: "担当", category: "カテゴリー", next: "次のシリーズ", process: "制作過程", film: "映像", copied: "コピーしました", copyHint: "選択してコピー：", contact: "広告・ビジュアル制作や展示のご依頼は、メールでお気軽にご連絡ください。" }
  };
  const CAT = { zh: { Broadcast: "影視", Campaign: "廣告", Editorial: "雜誌", Exhibition: "展覽", Fashion: "時尚", Music: "音樂", Personal: "個人" }, ja: { Broadcast: "映像", Campaign: "広告", Editorial: "雑誌", Exhibition: "展覧会", Fashion: "ファッション", Music: "音楽", Personal: "パーソナル" } };
  const t = k => (T[st.lang] && T[st.lang][k]) || T.en[k];
  // the words on screen follow the chosen language; the English originals are kept so nothing is lost when switching back
  function localizeWorks() {
    st.all.forEach(p => {
      if (!p._en) p._en = { title: p.title, client: p.client, role: p.role, cat: p.cat, desc: p.desc };
      const L = st.lang, b = p._en;
      p.title = (L !== "en" && p["title_" + L]) || b.title;
      p.client = (L !== "en" && p["client_" + L]) || b.client;
      p.role = (L !== "en" && p["role_" + L]) || b.role;
      p.desc = (L !== "en" && p["desc_" + L]) || b.desc;
      p.cat = (CAT[L] && CAT[L][b.cat]) || b.cat;
    });
  }
  const loc = (S, k) => (st.lang !== "en" && S[k + "_" + st.lang] && (Array.isArray(S[k + "_" + st.lang]) ? S[k + "_" + st.lang].length : true)) ? S[k + "_" + st.lang] : S[k];
  function applyLang(lang, quiet) {
    st.lang = T[lang] ? lang : "en";
    try { localStorage.setItem("pf-lang", st.lang); } catch (e) {}
    document.documentElement.lang = st.lang === "zh" ? "zh-Hant" : st.lang;
    document.querySelectorAll("[data-i18n]").forEach(n => (n.textContent = t(n.dataset.i18n)));
    document.querySelectorAll(".b-lang button").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.lang === st.lang)));
    localizeWorks();
    if (!quiet) { applyFonts(); renderGrid(); renderIndex(); renderAbout(); if (st.book) { const b = st.book; st.book = null; openSeries(b.p.slug, b.n); } }
  }
  document.addEventListener("click", e => { const b = e.target.closest(".b-lang button"); if (b) applyLang(b.dataset.lang); });

  // ---------- covers & order ----------
  const thumbOf = m => (m && (m.poster || m.src)) || "";
  const items = p => [...p.media, ...p.process];
  // small copies for thumbnails (img/t/), so browsers never hold dozens of full-size pictures at once; falls back to the original
  const small = u => (u && u.startsWith("img/") && !u.startsWith("img/t/")) ? "img/t/" + u.slice(4).replace(/\.(png|jpeg)$/i, ".jpg") : u;
  const thumbImg = (u, a = {}) => el("img", { ...a, src: small(u), onerror: e => { const im = e.target; if (im.src.includes("/img/t/")) im.src = u; } });
  function coverItem(p) {
    const c = st.covers[p.slug];
    return (c && items(p).find(m => thumbOf(m) === c || m.src === c)) || p.media.find(m => !m.yt) || p.media[0] || p.process[0];
  }
  const coverThumb = p => {
    const c = st.covers[p.slug];
    if (c && c.startsWith("https://i.ytimg.com/")) return c;
    const it = coverItem(p);
    return it ? thumbOf(it) : "";
  };
  // Pinned series fill the first row; everything else follows newest first.
  let byTime = null;
  function chrono() {
    if (byTime && byTime.src === st.all && byTime.n === st.all.length && byTime.k === st.all.map(p => p.slug + p.year).join()) return byTime.list;
    let last = 9999;
    const keyed = st.all.map((p, i) => { const y = parseInt(p.year, 10); if (y) last = y; return { p, y: y || last, i }; });
    keyed.sort((a, b) => b.y - a.y || a.i - b.i);
    byTime = { src: st.all, n: st.all.length, k: st.all.map(p => p.slug + p.year).join(), list: keyed.map(k => k.p) };
    return byTime.list;
  }
  // after the pinned ones: your own order if you have dragged things around; works not yet placed come first, newest first
  function ordered() {
    const pins = st.pinned.map(s => st.all.find(p => p.slug === s)).filter(Boolean);
    let rest = chrono().filter(p => !st.pinned.includes(p.slug));
    if (st.order && st.order.length) {
      const idx = new Map(st.order.map((s, i) => [s, i]));
      rest = [...rest.filter(p => !idx.has(p.slug)), ...rest.filter(p => idx.has(p.slug)).sort((a, b) => idx.get(a.slug) - idx.get(b.slug))];
    }
    // hidden works stay out of the site; in edit mode they still show, faded, so they can be brought back
    const editing = document.documentElement.classList.contains("pf-editing");
    return [...pins, ...rest].filter(p => editing || !p.hidden);
  }
  // ---------- colour per collection ----------
  function hexRgb(h) { const m = /^#?([0-9a-f]{6})$/i.exec(h || ""); if (!m) return [239, 239, 237]; const n = parseInt(m[1], 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  function applyTheme() { applyThemeColours(); layoutSides(false); }
  function applyThemeColours() {
    const bg = document.body.dataset.view === "index" ? (st.look.bgIndex || "#0a0a0a") : document.body.dataset.view === "about" ? (st.look.bgAbout || "#ffffff") : st.mode === "personal" ? st.look.bgPersonal : st.look.bgWork, [r, g, b] = hexRgb(bg);
    const lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255, dark = lum < 0.5, s = document.documentElement.style;
    const mix = (a, t) => `rgb(${[r, g, b].map(v => Math.round(v + (a - v) * t)).join(",")})`;
    s.setProperty("--bg", bg);
    s.setProperty("--glowc", st.mode === "personal" ? st.look.glowPersonal : st.look.glowWork);
    s.setProperty("--glowa", (st.look.glowA ?? 70) / 100);
    const L = st.look, gw = L.glowS ?? 70;
    s.setProperty("--gw", gw + "vw"); s.setProperty("--gh", gw * .55 + "vw");
    s.setProperty("--gshift", (L.gShift ?? 6) + "vw"); s.setProperty("--ghue", (L.gHue ?? -108) + "deg");
    s.setProperty("--gdim", (L.gDim ?? 45) / 100); s.setProperty("--gfade", (L.gFade ?? 40) / 100); s.setProperty("--gsoft", (L.gSoft ?? 14) + "px");
    paintOptic();
    s.setProperty("--veilc", `${r},${g},${b}`);
    s.setProperty("--ink", dark ? "#ece7de" : "#171717");
    s.setProperty("--mute", dark ? mix(236, .5) : mix(23, .45));
    s.setProperty("--rule", dark ? mix(255, .14) : mix(0, .13));
    s.setProperty("--tilebg", dark ? mix(255, .06) : mix(0, .05));
    s.setProperty("--paper", dark ? mix(255, .04) : "#f7f6f2");
    document.body.dataset.mode = st.mode;
    document.querySelectorAll(".tabs button").forEach(x => x.setAttribute("aria-selected", String(x.dataset.mode === st.mode)));
  }
  // Both sides share one column width; the side in focus shows `cols` columns, the other one.
  // The side in focus takes the width; the other folds away to its title and one line running down the page.
  function layoutSides(animate) {
    const sides = $("#sides"); if (!sides || !sides.clientWidth) return;
    const gx = st.look.gapx, W = sides.clientWidth;
    const phone = innerWidth <= 820;
    const sgap = phone ? 14 : Math.max(48, gx * 1.4);
    const fs = Math.max(28, Math.min(48, innerWidth * .03));
    // phones: the folded side is a thin strip, its title turned on its side
    const narrowW = phone ? 34 : Math.round(fs * 4.3 + 34);
    const left = st.mode === "work" ? W - sgap - narrowW : narrowW, right = W - sgap - left;
    sides.style.setProperty("--sgap", sgap + "px");
    sides.style.setProperty("--lw", left + "px");
    sides.style.setProperty("--rw", right + "px");
    sides.dataset.focus = st.mode;
    document.querySelectorAll(".side").forEach(x => {
      const isWide = x.dataset.side === st.mode, grid = x.querySelector(".grid");
      x.classList.toggle("narrow", !isWide);
      clearTimeout(x._t);
      if (isWide) x.classList.remove("mini");
      if (!animate) { x.classList.toggle("mini", !isWide); return; }
      if (isWide) {
        const cols = +getComputedStyle(document.documentElement).getPropertyValue("--cols") || st.look.cols;
        [...grid.querySelectorAll(".tile")].forEach((t, i) => {
          t.classList.remove("enter"); void t.offsetWidth;
          t.style.animationDelay = (0.35 + (i % cols) * 0.06 + Math.min(Math.floor(i / cols), 4) * 0.05) + "s";
          t.classList.add("enter");
        });
      } else {
        x._t = setTimeout(() => { if (x.classList.contains("narrow")) { x.classList.add("mini"); drawSpines(); } }, 900);
      }
    });
    requestAnimationFrame(drawSpines);
  }
  // the line: from beside the title, down under it, round the corner, then straight down the outer edge of the page
  function drawSpines() {
    document.body.dataset.spine = st.look.spine || "hook";
    document.querySelectorAll(".side").forEach(x => {
      let svg = x.querySelector(".spine");
      if (!svg) { svg = document.createElementNS("http://www.w3.org/2000/svg", "svg"); svg.setAttribute("class", "spine"); svg.setAttribute("aria-hidden", "true"); svg.append(document.createElementNS("http://www.w3.org/2000/svg", "path")); x.append(svg); }
      if (!x.classList.contains("mini")) return;
      const W = x.clientWidth, H = x.clientHeight, t = x.querySelector(".s-title"), sr = x.getBoundingClientRect(), tr = t.getBoundingClientRect();
      const top = tr.top - sr.top, bot = tr.bottom - sr.top, r = 16, e = 2;
      const y = bot + 22, onLeft = x.dataset.side === sides0(), sty = st.look.spine || "hook";
      const outer = onLeft ? e : W - e, inner = onLeft ? W - e : e;
      const tx0 = tr.left - sr.left, tx1 = tr.right - sr.left;
      svg.classList.toggle("dotted", sty === "dots");
      let d;
      if (innerWidth <= 820) { const lx = tr.right - sr.left + 5; d = `M${lx} ${top} V${bot}`; }   // phones: the line runs beside the upright title (under it, as read)
      else if (sty === "divider") d = `M${inner} ${top + 4} V${H - 2}`;                                    // a straight rule between the two sides
      else if (sty === "under") d = `M${tx0} ${bot + 12} H${tx1}`;                                    // only a line under the title
      else if (sty === "rotated") { const cx = (tx0 + tx1) / 2; d = `M${cx} ${bot + 18} V${H - 2}`; } // title turned on its side, the line carries on below it
      else if (sty === "dots") d = `M${outer} ${bot + 18} V${H - 2}`;                                 // a dotted line down the outer edge
      else if (sty === "sweep") {                                                                     // one long soft curve from the title to the edge
        const sx = onLeft ? Math.min(W - e, tx1 + 10) : Math.max(e, tx0 - 10);
        d = `M${sx} ${top + 4} C${sx} ${y + 90} ${outer} ${y + 10} ${outer} ${y + 190} V${H - 2}`;
      } else if (onLeft) {
        const sx = Math.min(W - e, tx1 + 10);                      // beside the end of the title
        d = `M${sx} ${top + 4} V${y - r} Q${sx} ${y} ${sx - r} ${y} H${e + r} Q${e} ${y} ${e} ${y + r} V${H - 2}`;
      } else {
        const sx = Math.max(e, tx0 - 10);                            // just before the title
        d = `M${sx} ${top + 4} V${y - r} Q${sx} ${y} ${sx + r} ${y} H${W - e - r} Q${W - e} ${y} ${W - e} ${y + r} V${H - 2}`;
      }
      svg.setAttribute("viewBox", `0 0 ${W} ${H}`); svg.setAttribute("width", W); svg.setAttribute("height", H);
      svg.firstChild.setAttribute("d", d);
    });
  }
  const sides0 = () => $("#sides .side").dataset.side;   // which collection sits on the left
  // colour helpers for the optical ghosts (each ghost is the glow colour, hue-shifted)
  function hexHsl(h) { let [r, g, b] = hexRgb(h).map(v => v / 255); const mx = Math.max(r, g, b), mn = Math.min(r, g, b); let H = 0, S = 0; const Lr = (mx + mn) / 2;
    if (mx !== mn) { const d = mx - mn; S = Lr > .5 ? d / (2 - mx - mn) : d / (mx + mn); H = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; H *= 60; } return [H, S * 100, Lr * 100]; }
  const hsla = (h, a) => `hsla(${h[0]},${h[1]}%,${h[2]}%,${a})`;
  let opticCols = null;
  function paintOptic() {
    const L = st.look, base = hexHsl(st.mode === "personal" ? L.glowPersonal : L.glowWork);
    opticCols = [base, ...[1, 2, 3].map(k => [(base[0] + (L.gHue ?? -108) * k + 720) % 360, base[1], base[2]])];
  }
  // typefaces: one for the big titles, one for everything else (Chinese falls back to the system's CJK font)
  const FBS = { en: '"Helvetica Neue",Helvetica,Arial,"Noto Sans TC","PingFang TC","Hiragino Sans",sans-serif', zh: '"Helvetica Neue",Helvetica,Arial,"PingFang TC","Noto Sans TC","Microsoft JhengHei",sans-serif', ja: '"Helvetica Neue",Helvetica,Arial,"Hiragino Sans","Hiragino Kaku Gothic ProN","Noto Sans JP","Yu Gothic",sans-serif' };
  function applyFonts() {
    const r = document.documentElement.style, b = st.look.fontBody || "Geist", h = st.look.fontHead || b, FB = FBS[st.lang] || FBS.en;
    r.setProperty("--sans", `"${b}",${FB}`);
    r.setProperty("--fhead", `"${h}",${FB}`);
    // tight tracking suits Geist; serifs and wider faces need more air
    r.setProperty("--lsk", { "Geist": 1, "Inter Tight": .8, "Instrument Sans": .8, "Space Grotesk": .7, "Instrument Serif": .1, "Fraunces": .45 }[h] ?? 1);
    requestAnimationFrame(() => { if (typeof drawSpines === "function") drawSpines(); });
  }
  function applyRatio() {
    applyFonts();
    applyTheme();
    const r = document.documentElement.style, L = st.look;
    const w = innerWidth, phone = w <= 820, tab = w <= 1100;
    r.setProperty("--cols", phone ? 2 : tab ? Math.min(L.cols, 5) : L.cols);
    r.setProperty("--gapx", (phone ? Math.min(L.gapx, 12) : L.gapx) + "px");
    r.setProperty("--gapy", (phone ? Math.min(L.gapy, 40) : L.gapy) + "px");
    r.setProperty("--blur", L.blur + "px"); r.setProperty("--gray", L.gray / 100);
    // Safari draws a picture blank under blur(0px), so leave the blur out entirely when it is off
    r.setProperty("--tfilt", [L.blur > 0 ? `blur(${L.blur}px)` : "", L.gray > 0 ? `grayscale(${L.gray / 100})` : ""].join(" ").trim() || "none"); r.setProperty("--veil", L.veil / 100);
    document.body.classList.toggle("r-orig", st.ratio === "orig");
    if (st.ratio !== "orig") document.documentElement.style.setProperty("--ratio", st.ratio);
  }

  // ---------- WORK grid ----------
  let io = null;
  // home grid: works with pictures first, works still without pictures at the end (the Index keeps everything in time order)
  const group = tier => { const l = ordered().filter(p => (p.tier === "personal") === (tier === "personal")); return [...l.filter(p => !p.empty), ...l.filter(p => p.empty)]; };
  // per-thumbnail framing: fill the cell (cropped, with a focal point) or fit the whole picture inside it, smaller
  function tileLook(slug) {
    const t = st.tiles[slug] || {}, fit = t.fit ? t.fit === "contain" : !!st.look.fitAll;
    return { cls: "t-img" + (fit ? " fit" : ""), style: `--tsz:${(t.size ?? 100) / 100};--tz:${(t.zoom ?? 100) / 100};--tpos:${t.pos || "50% 50%"}` };
  }
  function tiles(list) {
    return list.map((p, i) => el("li", { class: p.hidden ? "is-hidden" : null },
      el("a", { class: "tile", href: `#s-${p.slug}-1`, "aria-label": `${p.title}, ${p.client}` },
        p.empty
          // a series with no pictures yet: a quiet text block in place of the image
          ? el("div", { class: "t-img t-empty" }, el("span", { text: p.client || p.title }))
          : el("div", { class: tileLook(p.slug).cls, style: tileLook(p.slug).style },
            thumbImg(coverThumb(p), { alt: "", loading: i < 12 ? "eager" : "lazy", decoding: "async" })),
        el("div", { class: "t-cap cat-lbl" }, p.tier === "personal" ? "No. " + p.title : p.title))));
  }
  function renderGrid() {
    const w = group("work"), pe = group("personal");
    $("#gridWork").replaceChildren(...tiles(w));
    $("#gridPersonal").replaceChildren(...tiles(pe));
    $("#nWork").textContent = w.length; $("#nPersonal").textContent = pe.length;
    document.querySelectorAll(".n-work").forEach(x => (x.textContent = w.length)); document.querySelectorAll(".n-personal").forEach(x => (x.textContent = pe.length));
    // decode every cover ahead of time, so switching sides never waits on an image
    const warm = () => document.querySelectorAll(".tile img").forEach(im => { im.loading = "eager"; if (im.decode) im.decode().catch(() => {}); });
    (window.requestIdleCallback || (f => setTimeout(f, 600)))(warm, { timeout: 2000 });
    applyTheme();
    // touch screens: the tile in the middle of the screen comes into focus
    if (io) io.disconnect();
    if (matchMedia("(hover: none)").matches && "IntersectionObserver" in window) {
      io = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle("clear", e.isIntersecting)), { rootMargin: "-42% 0px -42% 0px" });
      document.querySelectorAll(".tile").forEach(t => io.observe(t));
    }
  }

  // ---------- switching collections ----------
  // Only the background changes: the top glow flares and its optical ghosts spread out, as in the explosion-light generator.
  let switching = false;
  function setMode(mode) {
    if (mode === st.mode || switching) return;
    switching = true; setTimeout(() => (switching = false), 1200);
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const oldBg = getComputedStyle(document.documentElement).getPropertyValue("--bg").trim();
    const oldVeil = getComputedStyle(document.documentElement).getPropertyValue("--veilc").trim();
    st.mode = mode;
    if (!reduce) {
      // hold the old colour on screen until the light starts revealing the new one
      const bf = $("#bgfade"); bf.style.transform = ""; bf.style.height = "100vh"; bf.style.background = oldBg; bf.style.opacity = 1;
      const pass = playOptic(2400, oldBg);
      veilFollow(pass, oldVeil);
      // phones show the two titles side by side at the top; desktops show each side's own title
      const title = document.querySelector(innerWidth <= 820 ? `.tabs button[data-mode="${mode}"]` : `.side[data-side="${mode}"] .s-title`);
      if (title) { title.classList.remove("sweeping"); void title.offsetWidth; title.classList.add("sweeping"); setTimeout(() => title.classList.remove("sweeping"), 1700); }
    }
    applyThemeColours();
    layoutSides(!reduce);
    history.replaceState(null, "", mode === "personal" ? "#personal" : "#work");
  }
  // Preview for the layout panel: plays the whole switch (light, half circle, fog) from the other side's colour, without switching.
  function previewSwitch() {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const other = st.mode === "personal" ? st.look.bgWork : st.look.bgPersonal;
    const bf = $("#bgfade"); bf.style.transform = ""; bf.style.height = "100vh"; bf.style.background = other; bf.style.opacity = 1;
    const pass = playOptic(2400, other);
    veilFollow(pass, hexRgb(other).join(","));
  }
  // The fog over each thumbnail keeps the old colour until the edge of the new colour reaches it.
  let veilT = [];
  function veilFollow(pass, oldVeil) {
    veilT.forEach(clearTimeout); veilT = [];
    if (!pass) return;
    document.querySelectorAll(".t-img").forEach(t => {
      const r = t.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) return;
      const ms = pass(r.left + r.width / 2, r.top + r.height / 2);
      t.style.setProperty("--veilc", oldVeil);
      veilT.push(setTimeout(() => t.style.removeProperty("--veilc"), Math.max(0, ms)));
    });
  }
  // The glow appears, flares like light hitting the lens, its ghosts spread out,
  // brushes down the screen and dissolves into the new background colour.
  // Drawn into one small canvas that the browser scales up: soft light needs no resolution, so it stays smooth.
  const bez = (x1, y1, x2, y2) => t => { let lo = 0, hi = 1, u = t; for (let i = 0; i < 14; i++) { u = (lo + hi) / 2; const x = 3 * (1 - u) * (1 - u) * u * x1 + 3 * (1 - u) * u * u * x2 + u * u * u; if (x < t) lo = u; else hi = u; } return 3 * (1 - u) * (1 - u) * u * y1 + 3 * (1 - u) * u * u * y2 + u * u * u; };
  const E1 = bez(.45, 0, .2, 1), E2 = bez(.55, 0, .35, 1);
  const pw = (u, ks) => { for (let i = 1; i < ks.length; i++) if (u <= ks[i][0]) { const [a, va] = ks[i - 1], [b, vb] = ks[i]; return va + (vb - va) * ((u - a) / (b - a || 1)); } return ks[ks.length - 1][1]; };
  let opticRun = 0, grainCv = null;
  function grain() {
    if (grainCv) return grainCv;
    grainCv = document.createElement("canvas"); grainCv.width = grainCv.height = 256;
    const g = grainCv.getContext("2d"), d = g.createImageData(256, 256);
    for (let i = 0; i < d.data.length; i += 4) { const v = Math.random() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 10; }
    g.putImageData(d, 0, 0); return grainCv;
  }
  // The new background colour is revealed from the top down, following the light:
  // above the glow it is already the new colour, below it the old one still shows, joined by a long soft gradient.
  const WIPE = [[0, 0], [.18, .1], [.45, .45], [.75, .82], [1, 1]];
  const wipeAt = (k, T) => { let lo = 0, hi = 1; for (let i = 0; i < 18; i++) { const m = (lo + hi) / 2; if (pw(E2(m), WIPE) < k) lo = m; else hi = m; } return lo * T; };
  let wipeRun = 0;
  function playWipe(T, oldBg) {
    const bf = $("#bgfade"), H = innerHeight, E = Math.round(H * .55);
    bf.style.height = (2 * H + E) + "px";
    bf.style.background = `linear-gradient(to bottom, transparent 0, transparent ${H}px, ${oldBg} ${H + E}px, ${oldBg} 100%)`;
    bf.style.opacity = 1;
    const run = ++wipeRun, t0 = performance.now();
    const step = now => {
      if (run !== wipeRun) return;
      const p = Math.min(1, (now - t0) / T), v = E2(p);
      // same path as the glow: slow start, gathers pace in the middle, eases out at the bottom
      const k = pw(v, WIPE);
      bf.style.transform = `translate3d(0,${-(H + E) + (H + E) * k}px,0)`;
      if (p < 1) requestAnimationFrame(step); else { bf.style.opacity = 0; bf.style.transform = ""; }
    };
    bf.style.transform = `translate3d(0,${-(H + E)}px,0)`;
    requestAnimationFrame(step);
    return (x, y) => wipeAt((y + E / 2) / (H + E), T) - 250;
  }
  // ---- smooth version: drawn per pixel on the graphics card, with fine dithering, so the light has no steps ----
  let gl = null, glProg = null, glU = null, glCv = null;
  function initGL() {
    if (gl !== null) return gl;
    glCv = document.createElement("canvas"); glCv.className = "optic"; glCv.setAttribute("aria-hidden", "true");
    const c = glCv.getContext("webgl", { premultipliedAlpha: true, alpha: true, antialias: false });
    if (!c) return (gl = false);
    const vs = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";
    const fs = `precision highp float;
      uniform vec2 uRes;uniform int uN;uniform float uSeed;
      uniform vec3 uOld;uniform float uAx;uniform vec4 uArc;uniform vec4 uRim;uniform vec4 uGeo[4];uniform vec3 uCol[4];uniform vec3 uCore[4];uniform float uP[20];uniform float uA[20];
      float h(vec2 q){return fract(sin(dot(q,vec2(12.9898,78.233)))*43758.5453);}
      void main(){
        vec2 px=vec2(gl_FragCoord.x,uRes.y-gl_FragCoord.y);
        vec3 acc=vec3(0.);float aa=0.;
        // the old colour outside a wide half circle that grows from the top centre; a soft rim of light rides its edge
        if(uArc.w>0.){
          float d=length(vec2((px.x-uArc.x)/uAx,px.y));
          float oa=smoothstep(uArc.y-uArc.z*.5,uArc.y+uArc.z*.5,d);
          acc=uOld*oa;aa=oa;
          float q=(d-uArc.y)/(uArc.z*.42);float ra=uRim.w*exp(-q*q);
          acc=uRim.rgb*ra+acc*(1.-ra);aa=ra+aa*(1.-ra);
        }
        for(int i=0;i<4;i++){
          if(i>=uN)break;
          vec4 g=uGeo[i];float d=length((px-g.xy)/g.zw);
          if(d<1.){
            float a=0.;
            for(int k=0;k<4;k++){float p0=uP[i*5+k],p1=uP[i*5+k+1];
              if(d>=p0&&d<=p1){float t=(d-p0)/max(p1-p0,1e-4);t=t*t*(3.-2.*t);a=mix(uA[i*5+k],uA[i*5+k+1],t);}}
            vec3 c=mix(uCore[i],uCol[i],smoothstep(0.,.25,d));
            acc=c*a+acc*(1.-a);aa=a+aa*(1.-a);
          }
        }
        float n=(h(gl_FragCoord.xy+uSeed)+h(gl_FragCoord.yx*1.37-uSeed)-1.)/255.*1.5;
        float a2=clamp(aa+n,0.,1.);
        gl_FragColor=vec4(clamp(acc+n,0.,a2),a2);
      }`;
    const sh = (t, s) => { const o = c.createShader(t); c.shaderSource(o, s); c.compileShader(o); return o; };
    const pr = c.createProgram(); c.attachShader(pr, sh(c.VERTEX_SHADER, vs)); c.attachShader(pr, sh(c.FRAGMENT_SHADER, fs)); c.linkProgram(pr);
    if (!c.getProgramParameter(pr, c.LINK_STATUS)) return (gl = false);
    c.useProgram(pr);
    const b = c.createBuffer(); c.bindBuffer(c.ARRAY_BUFFER, b); c.bufferData(c.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), c.STATIC_DRAW);
    const loc = c.getAttribLocation(pr, "p"); c.enableVertexAttribArray(loc); c.vertexAttribPointer(loc, 2, c.FLOAT, false, 0, 0);
    glU = {}; ["uRes", "uAx", "uN", "uSeed", "uOld", "uArc", "uRim", "uGeo", "uCol", "uCore", "uP", "uA"].forEach(k => (glU[k] = c.getUniformLocation(pr, k)));
    $("#optic").after(glCv); $("#optic").remove();
    glProg = pr; return (gl = c);
  }
  function hslRgb([H, S, Lr]) { S /= 100; Lr /= 100; const k = n => (n + H / 30) % 12, A = S * Math.min(Lr, 1 - Lr), f = n => Lr - A * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1)); return [f(0), f(8), f(4)]; }
  function playOptic(T = 2400, oldBg, plain) {
    if (initGL()) return playOpticGL(T, oldBg, plain);
    if (plain) return oldBg ? playWipe(T, oldBg) : null;
    playOptic2D(T);
    return oldBg ? playWipe(T, oldBg) : null;
  }
  function playOpticGL(T, oldBg, plain) {
    paintOptic();
    if (plain) {
      // black-and-white light: a near-neutral glow, and ghosts with only a faint optical tint (hue-shifted, barely saturated)
      const h0 = opticCols[0][0], dh = st.look.gHue ?? -108;
      opticCols = [[h0, 5, 88], ...[1, 2, 3].map(k => [(h0 + dh * k + 720) % 360, 20, 76])];
    }
    const c = gl, L = st.look, W = innerWidth, H = innerHeight, q = Math.min(devicePixelRatio || 1, 1.5) * .75;
    // tall screens: size the light as if the screen were landscape, and keep the circle round, so a phone sees what a desktop sees
    const Wg = Math.max(W, H * 1.6), ax = W >= H ? 1.3 : 1;
    glCv.width = Math.round(W * q); glCv.height = Math.round(H * q); c.viewport(0, 0, glCv.width, glCv.height);
    c.uniform2f(glU.uRes, glCv.width, glCv.height);
    const gw = Wg * (L.glowS ?? 70) / 100, gh = gw * .55, sh = (L.gShift ?? 6) * Wg / 100, peak = (L.glowA ?? 70) / 100;
    const ghosts = L.ghosts ?? 2, dim = (L.gDim ?? 45) / 100, fade = (L.gFade ?? 40) / 100, soft = (L.gSoft ?? 14) / 60;
    const dy = H * ((L.sweepY ?? 100) / 100) + gh * .46, cy0 = gh * .04;
    const rgb = opticCols.map(hslRgb), b0 = opticCols[0], coreRgb = hslRgb([b0[0], b0[1], Math.min(92, b0[2] + 22)]);
    // the half circle: wide, centred at the top; it ends past the far corners
    const E = Math.min(W, H) * .5, Rend = Math.hypot(W / 2 / ax, H) + E * .5, old = oldBg ? hexRgb(oldBg).map(x => x / 255) : null;
    const arcR = k => -E * .5 + (Rend + E * .5) * k;
    c.uniform3fv(glU.uOld, old || [0, 0, 0]); c.uniform1f(glU.uAx, ax);
    const bf = $("#bgfade");
    const run = ++opticRun, t0 = performance.now();
    let first = true;
    const frame = now => {
      if (run !== opticRun) return;
      const p = Math.min(1, (now - t0) / T), u = E1(p), v = E2(p);
      const env = pw(v, [[0, 0], [.18, peak], [.45, peak], [.75, peak * .35], [1, 0]]);
      const oy = dy * pw(v, [[0, 0], [.18, .12], [.45, .45], [.75, .8], [1, 1]]);
      const cx = W / 2, cy = cy0 + oy;
      const k = pw(v, WIPE);
      c.uniform4f(glU.uArc, cx * q, arcR(k) * q, E * q, old && p < 1 ? 1 : 0);
      c.uniform4f(glU.uRim, ...rgb[0], old ? env * (plain ? .45 : .55) : 0);
      if (first) { first = false; requestAnimationFrame(() => { if (run === opticRun && old) bf.style.opacity = 0; }); }
      const geo = [], col = [], core = [], P = [], A = [];
      const add = (x, y, rx, ry, c1, c0, stops) => { geo.push(x * q, y * q, Math.max(rx, 1) * q, Math.max(ry, 1) * q); col.push(...c1); core.push(...c0); stops.forEach(([o, al]) => { P.push(Math.min(1, Math.max(0, o))); A.push(Math.max(0, al)); }); };
      for (let k = ghosts; k >= 1; k--) {
        const a = env * dim * Math.pow(fade, k - 1) * pw(u, [[0, .6], [.38, 1], [.72, .7], [1, .3]]);
        const s = Math.pow(.94, k) * pw(u, [[0, .7], [.38, 1.2], [.72, 1.6], [1, 2]]);
        const x = cx - sh * k * pw(u, [[0, .4], [.38, 2.6], [.72, 4.2], [1, 5.5]]);
        const rim = .58 - soft * .12 * k, w = .14 + soft * .3 * k;
        add(x, cy, gw / 2 * s, gh / 2 * s, rgb[k], rgb[k], [[0, a * .35], [Math.max(0, rim - w), a * .3], [rim, a], [Math.min(.99, rim + w * .6), a * .3], [1, 0]]);
      }
      const ma = env * pw(u, [[0, .7], [.32, 1], [.7, .75], [1, .4]]);
      add(cx, cy, gw / 2 * pw(u, [[0, .6], [.32, 1.45], [.7, 1.9], [1, 2.4]]), gh / 2 * pw(u, [[0, .6], [.32, 1.7], [.7, 2.4], [1, 3.2]]), rgb[0], coreRgb,
        [[0, ma], [.22, ma * .95], [.48, ma * .55], [.72, ma * .18], [1, 0]]);
      const n = geo.length / 4;
      while (geo.length < 16) geo.push(0, 0, 1, 1); while (col.length < 12) { col.push(0, 0, 0); core.push(0, 0, 0); } while (P.length < 20) { P.push(0); A.push(0); }
      c.uniform1i(glU.uN, n); c.uniform1f(glU.uSeed, (now % 1000) / 10);
      c.uniform4fv(glU.uGeo, geo); c.uniform3fv(glU.uCol, col); c.uniform3fv(glU.uCore, core); c.uniform1fv(glU.uP, P); c.uniform1fv(glU.uA, A);
      c.clearColor(0, 0, 0, 0); c.clear(c.COLOR_BUFFER_BIT);
      if (p < 1) { c.drawArrays(c.TRIANGLES, 0, 3); requestAnimationFrame(frame); }
    };
    requestAnimationFrame(frame);
    if (!old) return null;
    return (x, y) => wipeAt((Math.hypot((x - W / 2) / ax, y) + E * .5) / (Rend + E * .5), T) - 200;
  }
  function playOptic2D(T = 2400) {
    const cv = $("#optic"), ctx = cv.getContext("2d"); if (!ctx) return;
    paintOptic();
    const L = st.look, R = 3, W = innerWidth, H = innerHeight;
    cv.width = Math.ceil(W / R); cv.height = Math.ceil(H / R);
    const gw = W * (L.glowS ?? 70) / 100, gh = gw * .55, sh = (L.gShift ?? 6) * W / 100, peak = (L.glowA ?? 70) / 100;
    const ghosts = L.ghosts ?? 2, dim = (L.gDim ?? 45) / 100, fade = (L.gFade ?? 40) / 100, soft = (L.gSoft ?? 14) / 60;
    const dy = H * ((L.sweepY ?? 100) / 100) + gh * .46, cy0 = gh * .04;
    const hs = (c, a) => `hsla(${c[0]},${c[1]}%,${c[2]}%,${Math.max(0, a)})`;
    const blob = (x, y, rx, ry, stops) => {
      ctx.save(); ctx.translate(x / R, y / R); ctx.scale(Math.max(rx, 1) / R, Math.max(ry, 1) / R);
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1); stops.forEach(([o, c]) => g.addColorStop(Math.min(1, Math.max(0, o)), c));
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 1, 0, 6.2832); ctx.fill(); ctx.restore();
    };
    const run = ++opticRun, t0 = performance.now();
    const frame = now => {
      if (run !== opticRun) return;
      const p = Math.min(1, (now - t0) / T), u = E1(p), v = E2(p);
      ctx.clearRect(0, 0, cv.width, cv.height);
      const env = pw(v, [[0, 0], [.18, peak], [.45, peak], [.75, peak * .35], [1, 0]]);
      const oy = dy * pw(v, [[0, 0], [.18, .12], [.45, .45], [.75, .8], [1, 1]]);
      const cx = W / 2, cy = cy0 + oy;
      ctx.globalAlpha = 1;
      for (let k = ghosts; k >= 1; k--) {
        const c = opticCols[k], a = env * dim * Math.pow(fade, k - 1) * pw(u, [[0, .6], [.38, 1], [.72, .7], [1, .3]]);
        const s = Math.pow(.94, k) * pw(u, [[0, .7], [.38, 1.2], [.72, 1.6], [1, 2]]);
        const x = cx - sh * k * pw(u, [[0, .4], [.38, 2.6], [.72, 4.2], [1, 5.5]]);
        const rim = .58 - soft * .12 * k, w = .14 + soft * .3 * k;
        blob(x, cy, gw / 2 * s, gh / 2 * s, [[0, hs(c, a * .35)], [rim - w, hs(c, a * .3)], [rim, hs(c, a)], [rim + w * .6, hs(c, a * .3)], [1, hs(c, 0)]]);
      }
      const b = opticCols[0], core = [b[0], b[1], Math.min(92, b[2] + 22)], ma = env * pw(u, [[0, .7], [.32, 1], [.7, .75], [1, .4]]);
      blob(cx, cy, gw / 2 * pw(u, [[0, .6], [.32, 1.45], [.7, 1.9], [1, 2.4]]), gh / 2 * pw(u, [[0, .6], [.32, 1.7], [.7, 2.4], [1, 3.2]]),
        [[0, hs(core, ma)], [.22, hs(b, ma * .95)], [.48, hs(b, ma * .55)], [.72, hs(b, ma * .18)], [1, hs(b, 0)]]);
      // a faint grain on top breaks up colour banding in the soft light
      if (env > .01) { ctx.globalAlpha = Math.min(1, env * 1.4); ctx.globalCompositeOperation = "source-atop"; ctx.fillStyle = ctx.createPattern(grain(), "repeat"); ctx.fillRect(0, 0, cv.width, cv.height); ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = 1; }
      if (p < 1) requestAnimationFrame(frame); else ctx.clearRect(0, 0, cv.width, cv.height);
    };
    requestAnimationFrame(frame);
  }
  // desktop: resting on the narrow side for a moment brings it into focus
  let hoverT = 0;
  document.addEventListener("mouseover", e => {
    if (!matchMedia("(hover: hover)").matches) return;
    const side = e.target.closest(".side");
    clearTimeout(hoverT);
    if (side && side.classList.contains("narrow")) hoverT = setTimeout(() => setMode(side.dataset.side), 260);
  });
  document.addEventListener("click", e => {
    const b = e.target.closest(".s-title,.tabs button");
    if (b) { setMode(b.dataset.mode); return; }
    const side = e.target.closest(".side.narrow");
    if (side) { e.preventDefault(); setMode(side.dataset.side); }
  });

  // ---------- SERIES ----------
  // One large image at a time; every photo of the series sits on the strip below.
  const seq = p => [...p.media.map(m => ({ m, proc: false })), ...p.process.map(m => ({ m, proc: true }))];
  function openSeries(slug, n) {
    const p = st.all.find(x => x.slug === slug);
    if (!p) return route("work");
    const list = seq(p), total = list.length;
    n = Math.max(1, Math.min(total, n || 1));
    const fresh = !st.book || st.book.p !== p;
    st.book = { p, n, total };
    $("#series").hidden = false; document.body.style.overflow = "hidden";
    document.title = `${p.title}, ${p.client} — Hsiu Wei Wu`;
    if (fresh) {
      const ord = group(p.tier === "personal" ? "personal" : "work"), i = ord.indexOf(p), next = ord[(i + 1) % ord.length];
      $("#srNo").textContent = `${pad(i + 1)} / ${pad(ord.length)}`;
      $("#srTitle").textContent = p.tier === "personal" ? "No. " + p.title : p.title;
      $("#srMeta").replaceChildren(
        el("dt", { text: t("client") }), el("dd", { text: p.client }),
        el("dt", { text: t("role") }), el("dd", { text: p.role }),
        el("dt", { text: t("category") }), el("dd", { text: p.cat }));
      const nx = $("#srNext"); nx.href = `#s-${next.slug}-1`;
      nx.replaceChildren(t("next"), el("b", { text: next.tier === "personal" ? "No. " + next.title : next.title }));
      const strip = [];
      list.forEach((x, k) => {
        if (x.proc && (k === 0 || !list[k - 1].proc)) strip.push(el("li", { class: "sep" }, t("process")));
        strip.push(el("li", {}, el("button", { type: "button", "aria-label": `Image ${k + 1} of ${total}${x.proc ? ", process" : ""}`, onclick: () => go(k + 1) },
          thumbImg(thumbOf(x.m), { alt: "", loading: k < 16 ? "eager" : "lazy" }),
          x.m.v || x.m.yt ? el("span", { class: "tag", text: t("film") }) : null)));
      });
      $("#srStrip").replaceChildren(...strip);
      $(".sr-strip-wrap").scrollLeft = 0;
    }
    const stage = $("#srStage");
    if (!total) {   // no pictures yet: the stage shows what the work was
      stage.replaceChildren(el("div", { class: "sr-empty in" }, el("p", { class: "sr-e-t", text: p.title }), el("p", { class: "sr-e-r", text: [p.client, p.role].filter(Boolean).join(" — ") })));
      $("#srPrev").disabled = true; $("#srCount").textContent = ""; return;
    }
    const x = list[n - 1], m = x.m;
    let node;
    if (m.yt) node = el("div", { class: "yt" }, el("iframe", { src: `https://www.youtube-nocookie.com/embed/${m.yt}?rel=0`, title: `${p.title} video`, allow: "autoplay; encrypted-media; picture-in-picture; fullscreen", allowfullscreen: true }));
    else if (m.v) { node = el("video", { src: m.v, poster: m.poster, muted: true, autoplay: true, loop: true, playsinline: true, controls: true }); node.muted = true; }
    else node = el("img", { src: m.src, alt: `${p.title}, image ${n} of ${total}`, decoding: "async" });
    const token = (st.swap = (st.swap || 0) + 1);
    // wait until the new picture is decoded, then cross-fade over the old one: no blank frame, no stutter
    const ready = node.tagName === "IMG" ? (node.decode ? node.decode().catch(() => {}) : Promise.resolve()) : Promise.resolve();
    ready.then(() => {
      if (token !== st.swap) return;
      const old = [...stage.children];
      stage.append(node);
      requestAnimationFrame(() => {
        node.classList.add("in");
        old.forEach(o => { o.classList.remove("in"); if (o.pause) o.pause(); setTimeout(() => o.remove(), 380); });
      });
    });
    $("#srPrev").disabled = n === 1;
    $("#srCount").textContent = `${pad(n)} / ${pad(total)}`;
    const btns = document.querySelectorAll("#srStrip button");
    btns.forEach((b, k) => b.toggleAttribute("aria-current", k === n - 1));
    const b = btns[n - 1], wrap = $(".sr-strip-wrap");
    if (b) wrap.scrollTo({ left: b.offsetLeft - wrap.clientWidth / 2 + b.clientWidth / 2, behavior: fresh ? "auto" : "smooth" });
    [n, n + 1, n - 2].forEach(k => { const q = list[k]; if (q && q.m.src) { const im = new Image(); im.src = q.m.src; im.decode && im.decode().catch(() => {}); } });
  }
  function go(n) { const b = st.book; if (!b) return; history.replaceState(null, "", `#s-${b.p.slug}-${n}`); openSeries(b.p.slug, n); }
  function turn(d) {
    const b = st.book; if (!b) return;
    const n = b.n + d;
    if (n < 1) return;
    if (n > b.total) { location.hash = $("#srNext").getAttribute("href"); return; }
    go(n);
  }
  function closeSeries() { location.hash = st.mode === "personal" ? "#personal" : "#work"; }
  $("#srClose").onclick = closeSeries;
  $("#srPrev").onclick = () => turn(-1);
  $("#srNextImg").onclick = () => turn(1);
  // the arrows rest quietly and brighten while the mouse moves
  let awakeT = 0;
  $("#series").addEventListener("pointermove", () => { $("#series").classList.add("awake"); clearTimeout(awakeT); awakeT = setTimeout(() => $("#series").classList.remove("awake"), 1400); });
  $("#srStage").addEventListener("click", e => {
    if (e.target.closest("video,iframe,.yt")) return;
    const r = e.currentTarget.getBoundingClientRect();
    turn(e.clientX < r.left + r.width / 3 ? -1 : 1);
  });
  document.addEventListener("keydown", e => {
    if ($("#series").hidden) return;
    if (e.key === "ArrowRight") turn(1);
    else if (e.key === "ArrowLeft") turn(-1);
    else if (e.key === "Escape") closeSeries();
  });
  let tx = null;
  $("#srStage").addEventListener("touchstart", e => (tx = e.touches[0].clientX), { passive: true });
  $("#srStage").addEventListener("touchend", e => { if (tx == null) return; const d = e.changedTouches[0].clientX - tx; if (Math.abs(d) > 40) { e.preventDefault(); turn(d < 0 ? 1 : -1); } tx = null; });

  // ---------- INDEX ----------
  // The list on the left; on the right a preview that stays in view: the series' cover, its name, and every other picture of it below.
  let ixCur = null, ixTok = 0;
  function showPreview(p) {
    if (!p || ixCur === p) return; ixCur = p;
    const ct = coverThumb(p);
    $("#ixImg").hidden = !ct; if (ct) setMain(ct);
    $("#ixCap").replaceChildren(el("b", { text: p.tier === "personal" ? "No. " + p.title : p.title }), " ", el("span", { text: p.tier === "personal" ? "Personal" : p.client }));
    const list = seq(p);
    $("#ixStrip").replaceChildren(...list.map((x, k) => {
      const link = el("a", { href: `#s-${p.slug}-${k + 1}`, "aria-label": `${p.title}, image ${k + 1}`, class: thumbOf(x.m) === coverThumb(p) ? "on" : "" },
        thumbImg(thumbOf(x.m), { alt: "", loading: "lazy", decoding: "async" }),
        x.m.v || x.m.yt ? el("span", { class: "tag", text: t("film") }) : null);
      const show = () => { setMain(thumbOf(x.m)); document.querySelectorAll("#ixStrip a.on").forEach(n => n.classList.remove("on")); link.classList.add("on"); };
      link.addEventListener("mouseenter", show); link.addEventListener("focus", show);
      return el("li", {}, link);
    }));
  }
  // swap the large picture once the new one is ready, so it never flashes empty
  function setMain(src) {
    const img = $("#ixImg"), tok = ++ixTok;
    const pre = new Image(); pre.src = src;
    (pre.decode ? pre.decode() : Promise.resolve()).catch(() => {}).then(() => {
      if (tok !== ixTok) return;
      img.src = src; img.animate && img.animate([{ opacity: .35 }, { opacity: 1 }], { duration: 220, easing: "ease-out" });
    });
  }
  function renderIndex() {
    const all = ordered();
    $("#list").replaceChildren(...all.map((p, i) => {
      const a = el("a", { href: `#s-${p.slug}-1` },
        el("span", { class: "l-no mono", text: pad(i + 1) }),
        el("span", { class: "l-t", text: p.tier === "personal" ? "No. " + p.title : p.title }),
        el("span", { class: "l-cl", text: p.client }),
        el("span", { class: "l-cat", text: p.cat }),
        );
      const on = () => { showPreview(p); document.querySelectorAll(".list a.cur").forEach(x => x.classList.remove("cur")); a.classList.add("cur"); };
      a.addEventListener("mouseenter", on); a.addEventListener("focus", on);
      return el("li", {}, a);
    }));
    ixCur = null; if (all[0]) { showPreview(all[0]); $("#list a").classList.add("cur"); }
  }

  // ---------- ABOUT ----------
  function renderAbout() {
    const S = st.site;
    $("#aHead").textContent = loc(S, "headline") || ""; $("#aHead").hidden = !loc(S, "headline");
    $("#bio").replaceChildren(...loc(S, "bio").map(t => el("p", { text: t })));
    $(".c-line").textContent = (st.lang !== "en" && S["contactLine_" + st.lang]) || (st.lang === "en" && S.contactLine) || t("contact");
    const mail = $(".js-mail"); mail.textContent = S.email;
    // one click copies the address and says so; no mail app pops up
    mail.onclick = async () => {
      let ok = false;
      try { await navigator.clipboard.writeText(S.email); ok = true; } catch (e) {
        const t = el("textarea", { text: S.email }); t.value = S.email; t.style.position = "fixed"; t.style.opacity = "0"; document.body.append(t); t.select();
        try { ok = document.execCommand("copy"); } catch (e2) {} t.remove();
      }
      const c = $("#copied"); c.textContent = ok ? t("copied") : t("copyHint") + S.email; c.classList.add("on");
      clearTimeout(mail._t); mail._t = setTimeout(() => c.classList.remove("on"), 1800);
    };
    const ig = $("#insta"); ig.hidden = !S.instagram; if (S.instagram) ig.href = S.instagram;
    const sc = S.selectedClients || []; $("#selClients").replaceChildren(...sc.flatMap((n, i) => [el("span", { class: "nw", text: n + (i < sc.length - 1 ? "," : "") }), i < sc.length - 1 ? " " : ""]));
    $("#services").replaceChildren(...(loc(S, "services") || []).map(t => el("li", { text: t })));
    // experience grouped by year, as in the first preview
    $("#exp").replaceChildren(...loc(S, "experience").map(g => el("div", { class: "exp-year" },
      el("p", { class: "mono exp-y", text: g.year || "" }),
      el("ul", {}, ...g.items.map(t => el("li", { text: t }))))));
    $("#clients").textContent = S.clients.join(", ");
    $("#edu").replaceChildren(...loc(S, "education").map(e => el("dd", { text: e.text })));
    $("#tools").textContent = S.tools.join(", ");
    applyAbout();
  }
  // which About sections are shown (switched in the layout panel)
  function applyAbout() {
    document.querySelectorAll("#v-about [data-sec]").forEach(s => (s.hidden = !st.about[s.dataset.sec]));
    const two = $("#v-about .two"); if (two) two.hidden = !st.about.education && !st.about.tools;
    const any = ["services", "experience", "clients", "education", "tools"].some(k => st.about[k]);
    const right = $("#v-about .a-right"); if (right) right.hidden = !any;
    $("#v-about").classList.toggle("solo", !any);   // nothing on the right: the text sits in the middle
  }

  // ---------- ROUTER ----------
  let lastScroll = 0, routed = false;
  function route(force) {
    const h = force || location.hash.slice(1) || "work";
    const m = h.match(/^s-(.+)-(\d+)$/);
    if (m) {
      if ($("#series").hidden) lastScroll = scrollY;
      openSeries(m[1], +m[2]); return;
    }
    const wasBook = !$("#series").hidden;
    $("#series").hidden = true; document.body.style.overflow = ""; st.book = null; $("#srStage").replaceChildren();
    if (h === "personal" || h === "work") { if (st.mode !== h) { st.mode = h; applyTheme(); } }
    const view = ["work", "index", "about"].includes(h) ? h : (h === "personal" ? "work" : "work");
    const prevView = document.body.dataset.view, changed = routed && prevView !== view && !wasBook;
    const oldBg = getComputedStyle(document.documentElement).getPropertyValue("--bg").trim();
    document.body.dataset.view = view;
    applyThemeColours();
    const newBg = getComputedStyle(document.documentElement).getPropertyValue("--bg").trim();
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (changed && !reduce && oldBg.toLowerCase() !== newBg.toLowerCase()) {
      const bf = $("#bgfade"); bf.style.transform = ""; bf.style.height = "100vh"; bf.style.background = oldBg; bf.style.opacity = 1;
      if (view === "index" || view === "about") playOptic(2000, oldBg, true);   // the circle with its light and ghosts in black and white, only a faint optical tint   // Index and About: their colour spreads out from the top as a growing circle
      else if (bf.animate) bf.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 700, easing: "ease" }).onfinish = () => (bf.style.opacity = 0);   // back home: a quiet fade
      else bf.style.opacity = 0;
    }
    ["work", "index", "about"].forEach(v => ($("#v-" + v).hidden = v !== view));
    if (changed && !reduce) { const v = $("#v-" + view); v.classList.remove("v-in"); void v.offsetWidth; v.classList.add("v-in"); }
    routed = true;
    if (view === "work") requestAnimationFrame(() => layoutSides(false));
    document.querySelectorAll(".b-nav a").forEach(a => a.toggleAttribute("aria-current", a.dataset.r === view));
    if (view !== "work") { /* keep the colour of the collection last viewed */ }
    document.title = "Hsiu Wei Wu, 3D Designer";
    window.scrollTo(0, wasBook && view === "work" ? lastScroll : 0);
  }

  addEventListener("resize", () => { applyRatio(); layoutSides(false); });
  if (document.fonts) document.fonts.ready.then(drawSpines);
  if ("ResizeObserver" in window) new ResizeObserver(() => drawSpines()).observe(document.getElementById("sides"));
  addEventListener("scroll", () => document.body.classList.toggle("scrolled", scrollY > 8), { passive: true });
  function rerender() { applyRatio(); renderGrid(); renderIndex(); }
  window.Portfolio = { st, applyLang, rerenderAbout: () => renderAbout(), applyFonts, applyAbout, tileLook, previewSwitch, drawSpines, applyRatio, applyTheme, layoutSides, playOptic, coverItem, coverThumb, thumbOf, items, ordered, rerender, el };

  Promise.all([fetch("content/works.json?v=" + Date.now()).then(r => r.json()), fetch("content/site.json?v=" + Date.now()).then(r => r.json())])
    .then(([w, s]) => {
      // tidy what the editor saves: drop empty rows, give YouTube items a picture if none was set
      w = w.filter(p => p && p.slug);
      w.forEach(p => {
        p.media = (p.media || []).filter(m => m && (m.src || m.v || m.yt));
        p.process = (p.process || []).filter(m => m && m.src);
        p.media.forEach(m => { if (m.yt && !m.poster) m.poster = `https://i.ytimg.com/vi/${m.yt}/hqdefault.jpg`; });
        if (!p.media.length && p.process.length) { p.media = p.process; p.process = []; }
        if (!p.cover) delete p.cover;
        p.title = p.title || p.slug; p.client = p.client || ""; p.role = p.role || ""; p.cat = p.cat || "";
      });
      w.forEach(p => (p.empty = !p.media.length));
      st.all = w; st.site = s;
      w.forEach(p => { if (p.cover) st.covers[p.slug] = p.cover; if (p.tile) st.tiles[p.slug] = p.tile; });
      if (s.home) { st.ratio = s.home.ratio || st.ratio; st.pinned = s.home.pinned || [];
        // pinned series can also be set on each work as a number (1 = first); used when the site settings list none
        if (!st.pinned.length) st.pinned = w.filter(p => +p.pin > 0).sort((a, b) => a.pin - b.pin).map(p => p.slug);
        st.order = s.home.order || [];
        if (!st.order.length) st.order = w.filter(p => +p.order > 0).sort((a, b) => a.order - b.order).map(p => p.slug); if (s.home.about) Object.assign(st.about, s.home.about); if (s.home.look) Object.assign(st.look, s.home.look); }
      let L0 = "en"; try { L0 = localStorage.getItem("pf-lang") || ""; } catch (e) {}
      if (!L0) { const nl = (navigator.language || "en").toLowerCase(); L0 = nl.startsWith("zh") ? "zh" : nl.startsWith("ja") ? "ja" : "en"; }
      applyLang(L0, true);
      applyRatio(); renderGrid(); renderIndex(); renderAbout();
      addEventListener("hashchange", () => route()); route();
      document.dispatchEvent(new Event("portfolio:ready"));
    });
})();
