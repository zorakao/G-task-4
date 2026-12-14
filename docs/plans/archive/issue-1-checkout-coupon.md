# Issue #1：結帳優惠碼

- 基準：最新 main `880ff0e`；分支 `issue-1-checkout-coupon`。
- Coupon 模組統一三組優惠碼、大小寫、門檻、四捨五入及上限規則。
- 訂單記錄原商品小計、優惠碼、折扣；折後小計用於免運判斷，總額包含完整運費。
- 新增 SQLite migration，舊訂單預設 discount=0、coupon_code=null；驗證失敗不進交易。
- 補 Unit/Integration；不修改指定驗收測試，不加入前端選做功能。
- 派 test-runner 執行 unit、integration、acceptance -- coupon；更新文件及 OpenAPI，開 PR 後派 reviewer，處理高嚴重度問題。
- 最後標籤 in-review，保留人工合併。

## 實作與驗證完成

- test-runner：Unit 79/79、Integration 13/13、acceptance -- coupon 10/10，退出碼皆0，無跳過。
- 三組皆使用記憶體 SQLite；DB/WAL/SHM 的 exists/size/mtime/SHA256 與開始前一致。
- tests/acceptance/coupon.test.js 未修改；OpenAPI 已重新產生與核對優惠碼欄位。
- PR 建立後進行唯讀 reviewer 審查，最後由人工決定合併。
