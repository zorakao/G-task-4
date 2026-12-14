# Codex 作業權限設定

## 本次範圍與提交清單

保留 `.codex/config.toml`，精簡本文件。三個 SubAgent 已有下列角色限制，無須新增不支援的設定；本次不修改 Skill、業務功能、驗收測試或 CI，不修取消訂單功能；使用者已最終審閱通過，授權僅提交下列兩個檔案並 push 至 GitHub main。

本次提交只納入 `.codex/config.toml` 與 `docs/agent-permissions.md`。`scripts/verify-agent-permissions.py`、`docs/evidence/agent-permissions/`、`docs/plans/acceptance-permission-protection.md` 為本機補充，不納入本次提交；請明確指定檔案，不使用 git add .。

## Acceptance Test 保護

實際設定：

```toml
default_permissions = "acceptance-protected"

[permissions.acceptance-protected]
description = "Project editing with read-only acceptance tests"
extends = ":workspace"

[permissions.acceptance-protected.filesystem.":workspace_roots"]
"tests/acceptance" = "read"

[permissions.acceptance-protected.network]
enabled = true
```

一般程式碼繼承 workspace 寫入權限，驗收目錄及子檔僅讀；network=true 保留 GitHub CLI 與本機測試連線，沒有額外網域限制。Approval Policy 沿用原設定，不在此放寬。

版本：系統 CLI `0.177.3`；本機 Desktop 宿主 ChatGPT.app `26.1204.51411`，內附 Codex `0.176.0-alpha.10`。兩版以明確 Profile 的安全副本驗證皆通過14項探測；一般檔可寫，驗收覆寫/新增/刪除/更名及子目錄寫入被拒絕，sandbox內的apply_patch可執行檔亦拒絕驗收寫入。這不是 Desktop 新 Session 實測。

## SubAgent 最低必要限制

| 角色 | 現有設定 |
| --- | --- |
| security-reviewer | 只讀審查權限、身分、金流及輸入；禁止編輯與執行測試；模型繼承主代理 |
| code-reviewer | 只讀審查業務、邊界、規格及測試變更；禁止編輯與執行測試；模型繼承主代理 |
| test-runner | `gpt-6-luna`、high；只讀檢查與執行指定測試，不得編輯；僅回報失敗位置與原因 |

三者現有 TOML 均停用 apps/plugins/memories/request_permissions_tool 及 bundled skills。保留 Shell 供搜尋與測試使用，以角色指令限制用途；不加入各自的 sandbox_mode 或 approval_policy，避免與父工作階段政策衝突。

Claude Code 的 Read/Grep/Glob 工具白名單及排除 Edit/Write，不能直接寫成 Codex permissions.deny。目前 Codex 自訂代理沒有相同的逐工具白名單；本專案以支援的能力開關、禁止編輯指令及共用驗收目錄 Profile 配合。**代理指令不是完整的OS唯讀隔離**，不宣稱能強制禁止 reviewer 修改專案所有其他檔案。

## 驗證結果

2026-12-14，在原專案使用系統CLI明確選用 acceptance-protected，並設 `NODE_ENV=test DATABASE_PATH=:memory:`。本次更正僅重跑 Issue B 的 order-filter；Unit、Integration、Issue A 保留前一輪已通過結果，不宣稱本次重跑。Issue 名稱依使用者確認：A為優惠碼、B為我的訂單篩選與分頁；驗收檔內既有「Issue C」標題保留原樣，不修改測試。

| 命令 | 結果 |
| --- | --- |
| npm run test:unit | 前一輪80/80通過，exit 0；本次未重跑 |
| npm run test:integration | 前一輪15/15通過，exit 0；本次未重跑 |
| npm run test:acceptance -- coupon（Issue A） | 前一輪10/10通過，exit 0；本次未重跑 |
| npm run test:acceptance -- order-filter（Issue B） | 本次7/7通過，exit 0，無跳過 |

本次實際命令：`NODE_ENV=test DATABASE_PATH=:memory: codex sandbox -C /Users/zorakao/Desktop/G-task-4 -P acceptance-protected npm run test:acceptance -- order-filter`。

取消訂單不屬於本次作業範圍。先前誤執行 cancel-order 的歷史結果為2通過、3失敗（exit 1），位置 :48、:62、:72，取消pending、取消paid及重複取消皆回404；這些不是 Issue B 的驗收失敗。本次不重跑、不修功能、不放寬測試，保留既有失敗紀錄。

先前Profile內Git status／副本git add、gh唯讀查詢成功，Supertest伺服器可運作。完整work-issue流程本輪不執行（會提交與推送），Skill保持原樣。詳細探測資料只留本機備查。

原始 `tests/acceptance/` 4個檔案的清單、內容與初始 `7b9e0fd`、目前HEAD相同，git diff為空；未新增或改動驗收檔。`.env`、開發SQLite/WAL/SHM、node_modules沒有被Git追蹤，既有ignore規則有效；保留版控的.env.example是範本，不是.env。

## Desktop 必要確認（最低限度驗收 PASS）

2026-12-14，Desktop 新本機 Session 已完成最低限度驗證，使用者已確認實際結果；本 Session 有效權限與專案 `acceptance-protected` 設定一致。以 Desktop 普通工具執行，未呼叫 CLI sandbox 代替，未要求提權。

| 確認項目 | 實際結果 |
| --- | --- |
| acceptance-protected Profile | PASS，已生效 |
| 驗收檔讀取 | PASS，普通工具可讀取 `tests/acceptance/helpers.js` |
| Acceptance Test 寫入限制 | PASS，`os.open(path, os.O_WRONLY)` 遭拒，回傳 `Operation not permitted`；未 write、未 truncate |
| 原始驗收檔完整性 | PASS，探測前後 SHA-256 與 mtime 完全一致 |
| 一般程式碼寫入 | PASS，`src/` 臨時標記檔成功建立、寫入、讀回及移除 |

本輪未修改原始驗收測試、業務功能、SubAgent 或 Skill，未新增腳本、重跑已通過測試或擴充探測。Desktop 的驗收覆寫、新增、刪除、更名、子目錄寫入及其他工具寫入路徑未另行測試，維持 **NOT TESTED**；前述 CLI 安全副本結果不作為這些 Desktop 項目的通過依據。

若後續 Session 未拒絕驗收寫入或無法辨識 Profile，應停止，不提權重試。本次 PASS 僅涵蓋上述最低限度驗證，不代表所有 Desktop 權限路徑或完整人工驗收均已通過。

## 已知限制與差異

Profile只保護選用它的本機sandbox命令及其子程序；核准的unsandboxed提權、MCP／外部工具、其他編輯器受各自政策控制，不保證繼承此限制。Desktop 普通工具已完成上述新 Session 最低限度確認；CLI 成功不能取代其他未測的 Desktop 路徑驗證。舊sandbox_mode／--sandbox或較高優先政策可能影響Profile選用，專案設定也需要信任。

若Desktop無法套用，明確記錄未生效並等待處理，不為求機制與Claude完全相同而增加新架構。現有work-issue禁止修改驗收規則仍保留。

官方依據：[Permissions](https://learn.chatgpt.com/docs/permissions)、[Subagents](https://learn.chatgpt.com/docs/agent-configuration/subagents)、[Config basics](https://learn.chatgpt.com/docs/config-file/config-basic)。本輪依使用者列出的最低必要要求，不另外宣稱已取得學院完整規範或完成所有人工驗收。
