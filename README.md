# 花卉電商網站｜第四場作業起始儲存庫

Node.js + Express + SQLite + EJS + Tailwind CSS 全端電商專案，為第三場結束後的範例專案，另外加上第四場作業所需的素材。專案介紹與完整文件請見 [docs/README.md](./docs/README.md)。

## 第四場作業前置準備

### 1. 用 Template 建立自己的儲存庫

1. 在本儲存庫頁面點選 **Use this template** → **Create a new repository**
2. 之後所有的 Issue、標籤、PR 與 Loop 都在你自己的儲存庫中進行，不要對本儲存庫開 Issue 或 PR

建立完成後，把自己的儲存庫 clone 到本機：

```bash
git clone <你的儲存庫網址>
cd <專案資料夾>
```

### 2. 安裝並登入 GitHub CLI

| 環境 | 安裝方式 |
|------|----------|
| macOS | `brew install gh` |
| Windows（PowerShell） | `winget install --id GitHub.cli` |
| Windows（WSL2）／Linux | 依 [官方安裝說明](https://github.com/cli/cli/blob/trunk/docs/install_linux.md) 安裝 |

```bash
gh auth login        # 依提示登入 GitHub
gh issue list        # 在專案資料夾中執行，沒有錯誤即代表設定完成
```

Windows 同學請在實際要使用的終端機環境（PowerShell 或 WSL2）中完成安裝與登入。

### 3. 安裝與啟動專案

```bash
npm install
cp .env.example .env    # 至少設定 JWT_SECRET
npm run start           # http://localhost:3001
```

要用 Postman 測試 API 時，執行 `npm run postman` 產生 `postman_collection.json` 再匯入（此檔不進版控），步驟見 [docs/TESTING.md](./docs/TESTING.md#postman-collection)。

## 第四場作業素材

| 位置 | 用途 |
|------|------|
| `tests/acceptance/` | 3 個 Issue 的驗收測試（**不得修改**） |

3 個 Issue 的標題與內容請見第四場作業說明的附錄，直接複製貼到你自己儲存庫的 GitHub Issue。

## 測試指令

| 指令 | 說明 |
|------|------|
| `npm run test:unit` | Unit／API 測試 |
| `npm run test:integration` | 結帳、DB、庫存、回滾與綠界整合測試 |
| `npm run test:acceptance` | 3 個 Issue 的驗收測試（依各 Issue 完成狀態分別驗證，不代表全套已通過） |
| `npm run test:acceptance -- coupon` | 只執行指定檔名的驗收測試（`coupon`、`cancel-order`、`order-filter`） |

GitHub Actions（`.github/workflows/test.yml`）只執行 `test:unit` 與 `test:integration`，不執行驗收測試與 E2E。

## Issue 工作流程

本專案目前使用 `zorakao/G-task-4`；下列 Skill 也限定該儲存庫及作者 `zorakao`，複用到其他儲存庫前須調整並核對身分。

### 單一 Issue：work-issue

Skill 位於 [.claude/skills/work-issue/SKILL.md](.claude/skills/work-issue/SKILL.md)，本機檔案目前待審閱、尚未提交。Claude Code 呼叫方式：

```text
/work-issue <編號>
```

先核對本人建立、OPEN 且含 `ready`，才改為 `in-progress`；從最新 main 開 `issue-<編號>-<名稱>`，實作並補 Unit/Integration，派 test-runner 執行 unit、integration 與該 Issue 驗收。更新 docs/OpenAPI、提交功能分支、建立含 `Closes #<編號>` 的 PR，再派程式與安全 reviewer 審查；高嚴重度問題須修正並重新驗證，最後改為 `in-review` 停止。

| 標籤 | 用途 |
| --- | --- |
| `ready` | 可交給 AI |
| `in-progress` | 處理中；不得重複領取 |
| `in-review` | PR 待人工合併；不領下一個 Issue |
| `needs-human` | 需人工介入；不自動重新領取 |

目前 Codex 的三個代理角色設定在 `.codex/agents/`；它們不是 Claude Code 原生代理檔。沒有同名原生代理時依 Skill 將角色契約交給可用子代理，不能把一般工具的禁止編輯指令當作強制唯讀沙箱。

### Issue Loop：排程逐輪處理

目前 Session 已建立每5分鐘的 Scheduled Task「Issue Loop」，由使用者在 Scheduled 手動管理/取消。排程設定保存於應用程式，不由此 README 或 Skill 檔自行啟用；不建立 Cron 或 Shell Loop。以下是既有排程的處理規則，日後修改文字不會自動更新已保存的排程指令。

每輪以 `--author @me --state open` 查詢本人 Issue，優先順序如下；做完一件事即結束本輪：

1. 有 `in-progress`：確認上一輪仍在執行就跳過；只有明確確認異常中斷且無活躍工作者，才回報並改 `needs-human`。狀態不明不猜測中斷。
2. 有 `in-review`：以 `gh pr checks` 核對關聯 PR。CI 執行中或成功則等待，不領新 Issue；失敗才取對應 head 的 `gh run view <run id> --log-failed`，交 test-runner 分析，由主代理修正並推送同一 PR。CI 未知不當作通過。
3. 有 `ready`：取建立時間最早的一個，執行 work-issue 流程。
4. 都沒有：不做事、不留言，等待下一輪；不自行取消排程。

CI 修正次數以該 Issue 的 Loop 回報留言為準，最多3次；開始前在同一回報預留 `issue-loop:ci-fix-attempt=K;head=SHA;run=RUN_ID` 標記，遇中斷也不重置次數。3次後仍失敗就改 `needs-human`，不得再嘗試第4次。同一 head/run 不重複啟動修正。修正期間以 `in-progress` 防重入，推送與必要測試/審查完成後恢復 `in-review`。

有動作時每輪同一 Issue 最多一則留言，先建立的進度留言在完成後編輯補齊，不另外重複新增；輪號按該 Issue 既有回報遞增。無動作的等待/跳過輪不留言：

```text
Loop 回報｜Issue #<編號>｜第 <N> 輪
- 本輪動作：
- CI 狀態：
- 下一步：
```

共同邊界：同時只處理一個本人 Issue；不得修改 `tests/acceptance/`、混入未提交的其他工作、直接推 main、合併 PR、啟用 auto-merge 或手動關閉 Issue。測試只用記憶體/獨立 DB，不執行真實金流或 E2E；受阻依證據回報，不放寬驗收。
