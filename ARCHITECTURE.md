# 作品集網站架構說明（Hsiu Wei Wu Portfolio）

這份文件記錄整個網站怎麼組成、資料放在哪裡、各功能怎麼運作。
目的有兩個：讓吳修維自己知道網站的全貌，以及讓之後任何一位 Claude（或工程師）讀完就能接手修改，不需要從頭摸索。

最後更新：2026-12-27

---

## 1. 網站在哪裡

| 項目 | 位置 |
|---|---|
| 網站網址 | https://hsiuweiwu.github.io |
| 原始碼倉庫 | https://github.com/HsiuWeiWU/hsiuweiwu.github.io （公開，分支 `main`） |
| 主機 | GitHub Pages（免費），推送到 `main` 後約 1 分鐘自動上線，沒有建置步驟 |
| 流量統計 | GoatCounter：https://hsiuweiwu.goatcounter.com （帳號 hsiuweiwu） |
| 表單式編輯（備用） | Pages CMS：https://app.pagescms.org （設定檔 `.pages.yml`） |
| 舊的 Claude 預覽版 | claude.ai artifact `24c01051-356f-4e0e-aecf-8fc50923c6e9`（G 版，資料存在 artifact 資料庫，**已不再同步**，只當開發歷史） |

**最重要的一句話**：GitHub 倉庫就是網站的全部。程式、文字、圖片、影片、設定都在裡面，每一次修改都有紀錄，可以退回任何舊版本。只要倉庫還在，網站就不會遺失。

---

## 2. 檔案結構

```
hsiuweiwu.github.io/
├─ index.html          頁面骨架：導覽列、Work/Personal 兩欄、Index、About、作品頁、GoatCounter
├─ style.css           所有樣式（含手機版 ≤820px）
├─ app.js              網站本體：讀資料、排版、動畫、語言切換、作品頁
├─ editor.js           編輯工具（縮圖工具、作品清單、版面面板、作品表單、文字表單）
├─ edit-github.js      編輯模式（只在 ?edit 時載入功能）：GitHub 連線、工具列、發布、草稿、復原、預覽、拖曳上傳
├─ content/
│  ├─ works.json       所有作品（65 件：49 件 Work、16 件 Personal）
│  └─ site.json        網站文字、About 內容、版面設定（顏色、字體、格數、光暈…）
├─ img/                作品原圖（長邊最大 2400px，JPG）
│  └─ t/               小縮圖（長邊 900px），首頁和索引用，避免 Safari 白格
├─ vid/                自己上傳的 mp4 和封面圖（YouTube 影片不在這裡）
├─ fonts/              可選字體（woff2）：Inter Tight、Geist、Instrument Sans/Serif、Fraunces、IBM Plex、Space Grotesk、Geist Mono
├─ .pages.yml          Pages CMS 的表單定義（中文欄位名稱）
├─ .nojekyll           讓 GitHub Pages 不做 Jekyll 處理
├─ README.md           給吳修維的操作說明（編輯模式、Pages CMS）
└─ ARCHITECTURE.md     本文件
```

`index.html` 引用 CSS 和 JS 時帶版本號（例如 `style.css?v=1212b`），每次改程式都要把版本號換掉，否則訪客的瀏覽器可能會用舊檔案 10 分鐘。

---

## 3. 資料格式

### 3.1 `content/works.json`（陣列，一個物件一件作品）

| 欄位 | 說明 |
|---|---|
| `slug` | 網址代號，唯一。作品頁網址是 `#s-<slug>-<第幾張>` |
| `title` / `title_zh` / `title_ja` | 標題（英文是主欄位，中日文空著就顯示英文） |
| `client` / `client_zh` / `client_ja` | 客戶 |
| `role` / `role_zh` / `role_ja` | 負責項目（以履歷為準，例如「Key visual — concept & design」） |
| `desc`（可加 `_zh` `_ja`） | 說明文字 |
| `year` | 年份字串 |
| `cat` | 分類：Fashion、Editorial、Music、Campaign、Broadcast、Exhibition、Personal |
| `tier` | `index` = Work（商業），`personal` = Personal（個人作品，標題是編號，顯示成「No. 548」） |
| `media` | 圖片／影片陣列：`{src,w,h}` 圖片；`{v,poster}` 自己的 mp4；`{yt,poster}` YouTube |
| `process` | 製作過程圖（目前多半空） |
| `cover` | 指定封面圖路徑；沒有就用第一張 |
| `tile` | 首頁縮圖設定：`{fit:"cover"|"contain", size, zoom, pos:"50% 50%"}` |
| `pin` | 置頂順序，1、2、3…；0 = 不置頂 |
| `order` | 手動排序位置；0 = 沒排過（依年份，新的在前） |
| `hidden` | `true` = 先不給訪客看（編輯模式裡會淡淡顯示） |

**排序規則**（`app.js` 的 `ordered()`）：置頂的照 `pin` 排在最前 → 沒手動排過的照年份 → 手動排過的照 `order`。

**個人作品命名**：標題就是編號（例如 550），`slug` 是 `no-550`，圖片檔名 `img/P550_01.jpg`…，小縮圖 `img/t/P550_01.jpg`。client/role 固定填 Personal／個人作品／パーソナル、Personal work／個人作品／パーソナルワーク。

### 3.2 `content/site.json`

- 基本：`name`、`role`（目前「3D Designer」）、`email`、`instagram`
- About 文字（都有 `_zh` `_ja` 版本）：`headline`、`bio`（段落陣列）、`contactLine`、`services`、`experience`（依年份分組，以履歷為準）、`education`
- 清單：`selectedClients`（精選客戶）、`clients`、`tools`
- `home.about`：About 頁各區塊開關（目前只開 `selected` 精選客戶）
- `home.look`：版面設定，例如：
  - 背景色 `bgWork` `bgPersonal` `bgIndex` `bgAbout`（About 固定 #efefed，Index 是黑色）
  - 字體 `fontHead` `fontBody`、格數 `cols`、間距 `gapx` `gapy`
  - 縮圖效果 `blur`（模糊，0 = 關）、`gray`（灰階）、`veil`（淡化）、`fitAll`（全部完整縮小）
  - 光學切換效果 `glowWork` `glowPersonal` `glowS` `glowA` `ghosts` `gShift` `gHue` `gSoft` `gFade` `gDim` `sweepY`
  - 縮起來那一側的線條樣式 `spine`（目前 `under`）

---

## 4. 網站本體（`app.js`）重點

- **語言**：依瀏覽器自動選（中文 → 中、日文 → 日、其他 → EN），右上角可切換。UI 字串在 `T` 字典；作品欄位用 `localizeWorks()` 讀 `欄位_語言`，英文原文存在 `p._en`。
- **首頁兩欄**：Work 和 Personal 並排，正在看的那邊寬，另一邊縮成細條（`layoutSides`、`drawSpines`）。手機版（≤820px）改成上方兩個標題並排、大小互換，作品全寬兩欄。
- **切換動畫**：WebGL 光學效果（`playOptic`）——半圓擴張、光暈、殘影、邊緣光；Index／About 用黑白版本（黑球／白球擴張）。不支援 WebGL 時退回 2D 版。直式螢幕會依橫向比例計算，讓手機看起來和電腦一樣。
- **縮圖**：用 `img/t/` 小縮圖，載入失敗自動退回原圖。模糊設 0 時完全不下 blur 指令（Safari 對 `blur(0px)` 會畫成白格）。「完整縮小」的縮圖不用 object-fit，改用絕對定位置中（另一個 Safari 白格問題）。
- **作品頁**：大圖／影片、下方縮圖列、左右切換、下一個系列。YouTube 用 iframe 嵌入。
- **Index 頁**：黑底，上方大預覽，下方是該系列其他圖。
- **About**：Email 點一下複製、Instagram 連結、精選客戶等可開關的區塊。

---

## 5. 編輯模式（`edit-github.js` + `editor.js`）

**進入方式**：網址加 `?edit`，或在左上角名字上 1.5 秒內連點 5 下。一般訪客不會載入任何編輯功能。

**第一次**：貼一組 GitHub fine-grained 權杖（只限這個倉庫、Contents 讀寫），存在該瀏覽器的 localStorage（`pf-token`、`pf-owner`、`pf-repo`）。權杖不會傳給任何人，也不在倉庫裡。目前的權杖 2027-12 到期，到期前 30 天工具列會提醒。

**功能**：
- 底部工具列：＋新增作品、作品、版面、文字、↶ 復原、預覽、發布、⋯（退回上一次發布前／重新連接 GitHub／離開編輯模式）
- 首頁縮圖上（手機點「⋯」）：置頂、← →、裁切、編輯、隱藏、刪除；直接拖曳排序
- 拖圖片或資料夾進網頁＝新增作品；拖到某張縮圖上＝加進那件作品
- 作品頁上直接點標題、客戶、負責項目修改；「編輯這件作品」開表單（英中日三欄並排、圖片拖曳排序）
- 圖片在瀏覽器裡自動壓成 2400px（q0.86）並做 900px 小縮圖
- 草稿自動存在 IndexedDB（`pf-edit` 資料庫），關掉分頁也不會遺失
- 預覽：iframe 開 `?pfpreview`，讀草稿，顯示訪客會看到的樣子（含未發布變更），可切電腦／手機尺寸

**發布流程**：把 works.json、site.json 和新圖片用 GitHub Git Data API（blobs → tree → commit → 更新 ref）一次存成一個 commit，訊息以「Update from edit mode:」開頭。之後輪詢網站上的 works.json，內容一致就顯示「已更新 ✓」。
「退回上一次發布前」會找最後一個改過 works.json 的 commit，把 works.json 和 site.json 恢復成它的上一版（不動圖片和程式）。

**預覽版相容**：`editor.js` 原本是給 Claude artifact 資料庫用的（`window.claude.use()`），`edit-github.js` 做了一個同介面的假資料庫，所以同一份 editor.js 兩邊都能跑。

---

## 6. 修改網站時的規矩（給之後的 Claude）

1. **只改 GitHub 倉庫這一版**，不要改 Claude 預覽版（兩邊不同步）。
2. 改之前先 `git fetch` 和合併，因為吳修維可能剛用編輯模式發布過。推送前再 fetch 一次。
3. 改了 CSS／JS 就更新 `index.html` 裡的 `?v=` 版本號。
4. 新增圖片時，同時產生 `img/t/` 的 900px 小縮圖。
5. 文字三語同步；作品的負責項目以吳修維的履歷為準。
6. Professor.E 季別保持 FW（例如 FW21、FW20），不要改成 AW。
7. 推送前用 Playwright 開 `?edit` 測試，GitHub API 可以用 route 模擬。
8. 吳修維沒有程式背景：回報時講結果和怎麼操作，不講程式細節。

---

## 7. 萬一出事怎麼救

- **網站改壞了**：編輯模式「⋯ → 退回上一次發布前」；或在 GitHub 倉庫的 commit 紀錄裡找到正常的版本還原。
- **權杖失效**：「⋯ → 重新連接 GitHub」，照畫面步驟產生新權杖。
- **GitHub 帳號出問題**：用備份（倉庫的完整 zip）建一個新倉庫，名稱用「帳號.github.io」，上傳全部檔案，在 Settings → Pages 選 main 分支，就會重新上線。
- **想搬到別的主機**：整個資料夾是純靜態檔案，放到任何靜態主機（Netlify、Cloudflare Pages、一般主機）都能直接運作，不需要資料庫或伺服器程式。
