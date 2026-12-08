# njupt-kb

[English](README.md) | [简体中文](README.zh-CN.md) | 繁體中文 | [日本語](README.ja.md)

這是 [2552555/njupt-kb](https://github.com/2552555/njupt-kb) 的 fork，面向南京郵電大學（NJUPT）的校園知識庫。學生可以共享課程資料、發布保研經驗，並檢索既有內容。

維護者：[dreamnight16](https://github.com/dreamnight16)。上游歸屬、授權狀態以及本 fork 實際改動的檔案清單見 [docs/UPSTREAM.md](docs/UPSTREAM.md)。

![njupt-kb 首頁，本機實際執行](docs/screenshots/desktop-home.png)

*本機建置的首頁：檔案總數來自 API，沒有佔位計數器。*

## 為什麼 fork

上游是 v1.0 快照。前後端登入契約不一致：前端傳送 multipart 的 `username`，後端接收 JSON `email` 並回傳 `token`，而前端讀取 `access_token`。AI 頁面使用硬編碼預設直接回答，從未呼叫 API。這兩條路徑都沒有自動化測試。本 fork 修正契約，以有邊界的本地檢索取代虛假的 AI 回答，並補上 API 與權限邊界測試。

## 已實作

- FastAPI 後端：SQLAlchemy 非同步模型、JWT 認證、資源、積分、留言、收藏、搜尋，以及保研/競賽/轉專業/考研專欄。
- 登入與註冊接收 JSON `{email, password}`，回傳 `{token, user}`。
- 資源修改/刪除僅限上傳者或管理員。下載扣除 2 積分並向上傳者獎勵 1 積分；積分不足回傳 400。
- `/api/ai/chat` 在生效中的資源與保研經驗上做本地關鍵字檢索，回傳命中的來源，標記 `model_used="local-keyword-retrieval"`，不聲稱生成答案，也不呼叫外部模型 API。
- Next.js 前端使用 JSON 登入契約，只顯示伺服器提供的個人資料欄位；已移除偽造的活動熱力圖與等級/評分數值。
- 憑證使用帶鹽 scrypt（n=2^14, r=8, p=1）雜湊，參數與鹽寫入雜湊字串；相容舊的無鹽 SHA-256 雜湊，並在登入成功後自動升級。
- 登入在每個後端程序內按客戶端 IP + 電子郵件限制 15 分鐘內 5 次失敗，超過後回傳 429 並帶 `Retry-After`。
- `SECRET_KEY` 缺失或仍為已知開發佔位符時後端拒絕啟動；CORS 預設只允許明確的 localhost 來源，並拒絕通配來源。
- 40 個 pytest 測試涵蓋登入契約、JWT 拒絕路徑、憑證雜湊/升級、登入限流、資源歸屬/管理員權限、下載積分與 AI 檢索/儲存。

## 介面

前端依 DNDL 3.0（Precision Paper）組織。固定層 `frontend/public/vendor/dndl3/`（`tokens.css`、`dndl.css`、`js/dndl.js` 與 `assets/fonts/`）原樣複製自 dreamnight-design 提交 3c4937b（3.0.0-rc.1），未改動 token 值；`html[data-theme]` 與 `data-density` 選擇主題脈絡，`frontend/src/kb.css` 定義本產品的頁面構圖。領域物件到介面位置的對應見 [docs/DNDL-OBJECTS.md](docs/DNDL-OBJECTS.md)，遷移偏離與環境限制見 [docs/DNDL-DECISIONS.md](docs/DNDL-DECISIONS.md)。

以下截圖都來自本機實際執行的建置，使用合成種子資料，2026-12-08 拍攝，尺寸為 1440x900 與 390x844；未標註的為 paper 主題。

![帶類型篩選的資料列表](docs/screenshots/desktop-resources.png)

*資料目錄：類型篩選、搜尋、排序與分頁都由 API 提供資料。*

![帶中繼資料與留言的資料詳情](docs/screenshots/desktop-resource-detail.png)

*資料詳情：中繼資料面板、下載/收藏/留言操作，以及上傳者自己的刪除入口。*

![搜尋無結果](docs/screenshots/desktop-empty-search.png)

*空結果：頁面明確說明沒有符合記錄，並引導上傳，不編造結果。*

![登入失敗與本地化錯誤](docs/screenshots/desktop-login-failure.png)

*登入失敗：後端的憑證錯誤留在表單內，並以中文顯示。*

![終端主題首頁](docs/screenshots/desktop-home-terminal.png)

*同一建置的終端主題：固定層翻轉畫布與墨色，檔案牌仍是視覺錨點。*

![行動版首頁](docs/screenshots/mobile-home.png)

*390x844 的行動版首頁：rail 隱藏，8 個入口全部保留在可橫向捲動的頂欄。*

## 目錄

- `backend/` FastAPI 應用、SQLAlchemy 模型、pytest 測試。
- `frontend/` Next.js 16 應用（React 19、Zustand、axios）。
- `docs/UPSTREAM.md` 上游歸屬與改動邊界。
- `docs/DNDL-OBJECTS.md` 領域物件到介面的對應與 DNDL token 角色。
- `docs/DNDL-DECISIONS.md` DNDL 3.0 遷移偏離、環境限制與審計證據。

## 後端

需要 Python 3.11 或更新版本；下列測試在 Python 3.14.3 上執行。

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt -r requirements-dev.txt
Copy-Item .env.example .env
uvicorn app.main:app --reload --port 8000
```

啟動前將 `.env.example` 複製為 `.env`，並把 `SECRET_KEY` 設為隨機值，例如 `python -c "import secrets; print(secrets.token_urlsafe(32))"` 的輸出。留空或使用已知佔位符時服務會拒絕啟動。

API 監聽 `http://localhost:8000`，OpenAPI 文件在 `/docs`，健康檢查在 `/api/health`。資料庫預設使用 `backend/.env` 中 `DATABASE_URL` 指定的 SQLite 檔案。啟動時以 `create_all` 建表，沒有遷移檔案。

## 前端

需要 Node.js 20 或更新版本（已在 24.14.1 上驗證）。

```powershell
cd frontend
npm install
npm run dev
```

介面位於 `http://localhost:3000`，並將 `/api/*` 重寫到 `NEXT_PUBLIC_API_URL`（預設 `http://localhost:8000`）。

正式建置包含 TypeScript 檢查；發布前必須通過。已在 Next.js 16.2.12 上驗證 15/15 靜態頁面，退出碼 0。

```powershell
npm run build
```

## 測試

```powershell
cd backend
python -m pytest
```

目前預期結果：`40 passed`。測試使用暫存 SQLite 資料庫，不使用校園帳號或私有資料。

## 使用

1. 使用以 `@njupt.edu.cn` 結尾的電子郵件註冊；本地建立的測試帳號即可。
2. 登入後可上傳或編輯資源，並在搜尋頁或 AI 頁檢索符合的資料與經驗帖。
3. AI 頁第一則訊息會明確說明：這裡執行的是本地關鍵字檢索，不生成答案。

## 限制

- 沒有 Alembic 遷移；啟動時以 `create_all` 建表。
- 沒有 CI 設定。測試與建置僅在 Windows 本地執行。
- 檢索是標題/描述/目標院校/專業/建議上的子字串比對，不是語意檢索，也不生成文章。
- 沒有校園 SSO，也沒有電子郵件驗證；註冊只檢查郵件網域與密碼長度。
- `backend/.env` 不再被追蹤；從 `.env.example` 複製並產生密鑰。`.env.production` 仍是繼承的佔位模板。沒有非佔位 `SECRET_KEY` 時啟動失敗。
- 登入限流是程序內且按 worker 獨立，重啟即清空；多 worker/多實例不共享失敗計數。限流鍵為 `request.client.host` + 電子郵件，若反向代理後的真實客戶端位址有意義，需要正確轉發。
- 舊雜湊只會在帳號成功登入時升級；不活躍帳號會保留舊雜湊直到下次登入。
- 本 fork 未部署，也未做發布驗證。

## 授權

檢查本 fork 時（2026-12-06），上游沒有 LICENSE 檔案，GitHub API 回報 `license: null`。本儲存庫不對上游程式碼重新授權。再散布前請閱讀 [docs/UPSTREAM.md](docs/UPSTREAM.md)。