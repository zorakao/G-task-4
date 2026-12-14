# AI 審查問題修正

- 範圍：docs/ai-review.md 的 R1–R5；不執行 E2E 或真實付款。
- 修正：訂單擁有權、PATCH 正整數驗證、滿額運費門檻、合併庫存下降與零庫存、缺付款簽章拒絕。
- 驗證：補回歸測試，執行 test:unit 及 test:integration；前後核對本機 DB/WAL/SHM。
- 完成後更新審查報告並將本計畫移至 archive，提交並推送 main（含既有 SubAgent 設定）。

## 完成紀錄

- R1–R5 修正及回歸測試完成。
- Unit 62/62、Integration 10/10 通過，無跳過；DB/WAL/SHM 檔案快照前後一致。
- 原始審查與受阻紀錄保留於 docs/ai-review.md；本輪結果另列。
