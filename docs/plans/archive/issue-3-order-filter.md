# Issue #3 我的訂單篩選與分頁

- Base：origin/main `3dfaf6a`；分支 `issue-3-order-filter`。
- 實作會員列表 status/page/limit，預設1/10、limit最大50；非法輸入400。
- count 與資料查詢均限制本人及相同狀態，新到舊排序並以 rowid 解決同秒排序。
- 保留前端 data.orders 讀取方式；以回歸測試確認新格式相容，不新增選做分頁 UI。
- 不變更後台列表或 tests/acceptance/；保留未提交 work-issue Skill。
- test-runner 必跑 unit、integration、acceptance -- order-filter；更新 docs/OpenAPI，開 PR 再派雙 reviewer，到 in-review 停止。

## 實作驗證完成

- test-runner：Unit 80/80、Integration 15/15、acceptance -- order-filter 7/7；退出碼均0，無失敗/跳過。
- DB/WAL/SHM 前後存在狀態、大小、mtime_ns、SHA256 一致；驗收檔未改。
- OpenAPI已生成並核對查詢參數及pagination。前端新格式相容以Unit驗證，未執行瀏覽器/E2E。
- 未提交Skill的SHA256保持14c0d38c99eb965436c0f86443a9e18ed4b54cb47e1409a5f529a937ba40cabb，不納入提交。
- PR建立後委派雙reviewer，最後in-review等待人工合併。
