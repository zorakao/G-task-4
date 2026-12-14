# AI 審查紀錄

目前狀態：R1–R5 已修正，修正後 Unit 62/62、Integration 10/10 通過（退出碼均為 0）。下方保留首輪審查與受阻紀錄，請見文末「修正與重新驗證」了解本輪結果。

- 日期：2026-12-14（Asia/Tokyo）
- 專案：G-task-4
- 審查 HEAD：`ad37c8e04722bb5005bd7ee82c526be2b5ac44d0`
- 範圍：訂單、付款、運費、購物車、必要認證流程與相關測試的現況審查。
- 分工：`security-reviewer` 與 `code-reviewer` 並行唯讀審查，兩者完成後由 `test-runner` 執行指定測試。代理依各自 `.codex/agents/*.toml` 指令工作；測試代理使用 `gpt-6-luna`。
- 首輪審查只新增本報告，未修正程式或提交；後續修正與提交另記於文末。
- 「靜態確認」指程式路徑及專案規格核對；不代表已新增測試或完成動態重現。以下問題的專用重現均為 NOT TESTED。

## 問題摘要

| 編號 | 優先級 | 問題 | 來源 | 狀態 |
| --- | --- | --- | --- | --- |
| R1 | P1 | 訂單詳情缺少擁有權檢查 | security-reviewer、code-reviewer | 靜態確認 |
| R2 | P1 | 購物車 PATCH 接受小數數量，影響訂單與庫存 | security-reviewer、code-reviewer | 靜態確認 |
| R3 | P2 | 正好 1,500 元仍收基本運費，對應測試被跳過 | code-reviewer | 靜態確認 |
| R4 | P2 | 登入合併購物車未封頂會員既有超量品項 | code-reviewer | 靜態確認 |
| R5 | P2 | 付款查詢已付回應缺少簽章時仍被接受 | security-reviewer | 驗證分支缺口確認；外部可利用性 UNCONFIRMED |

P1 表示應優先處理的授權或資料完整性問題；P2 表示業務規則或付款驗證缺口。所有建議均未實作。

## R1：訂單詳情缺少擁有權檢查

- 位置：[orderRoutes.js:350](../src/routes/orderRoutes.js#L350)、[orderService.js:21](../src/services/orderService.js#L21)。
- 觸發：會員 B 取得會員 A 的訂單 UUID，以 B 的 JWT 呼叫 `GET /api/orders/{A-order-id}`。
- 實際：路由通過登入驗證後直接使用 `findOrderById`，沒有檢查 `req.user.userId`，並回傳完整訂單與品項，包含收件姓名、Email、地址及會員 ID。
- 預期：依 [FEATURES.md:288](FEATURES.md#L288)，僅能查看自己的訂單；非本人不應取得資料。
- 影響：跨會員訂單個資外洩。需要知道訂單 UUID，但 UUID 不可取代資源授權。
- 最小建議：改用既有 `findOrderForUser(id, userId)`，非本人回 404。
- 測試缺口：[orders.test.js:110](../tests/orders.test.js#L110) 只測本人與不存在的訂單，缺少會員 B 讀取會員 A 訂單的負向案例。

## R2：購物車 PATCH 未驗證正整數

- 位置：[cartRoutes.js:296](../src/routes/cartRoutes.js#L296)、[database.js:36](../src/database.js#L36)、[orderService.js:58](../src/services/orderService.js#L58)、[orderService.js:103](../src/services/orderService.js#L103)。
- 觸發：正常加入商品後，對自己的購物車品項 PATCH `{"quantity": 1.5}`，商品庫存至少為 2，再建立訂單。
- 實際：`Number(quantity)` 與 `Number.isNaN` 只擋非數字，正小數通過庫存檢查。SQLite 非 STRICT 表的 INTEGER affinity 及 `CHECK(quantity > 0)` 不強制整數；結帳沒有再檢查整數，會以小數計價、寫品項快照並扣庫存。
- 預期：依 [FEATURES.md:191](FEATURES.md#L191) 及 :202 的正整數規則，不合法數量應回 400 且保留原資料。
- 影響：可建立半件商品、非整數庫存或金額；零與負數會落入 DB constraint error，成為 500 而非驗證錯誤。布林與陣列亦可能被 `Number()` 轉成合法數值。
- 最小建議：PATCH 與 POST 共用 [validators.js:15](../src/utils/validators.js#L15) 的 `parsePositiveInteger`；結帳處亦防禦不合法數量。
- 測試缺口：[cart.test.js:46](../tests/cart.test.js#L46) 的 PATCH 僅測正常整數；:100 的非整數否定案例只覆蓋 POST。應補 PATCH 小數、0、負數、null、布林、陣列，核對拒絕後欄位未變，及異常數量不能形成訂單。

## R3：免運門檻錯誤且測試被跳過

- 位置：[shipping.js:39](../src/utils/shipping.js#L39)、[shipping.test.js:29](../tests/shipping.test.js#L29)、[checkout.js:26](../public/js/pages/checkout.js#L26)。
- 觸發：商品小計正好 1,500 元。
- 實際：後端使用 `subtotal > 1500`，仍收宅配 120 元或超商 60 元基本運費；前端使用 `>= 1500`，顯示免基本運費，與建單及送金流的金額不一致。
- 預期：[FEATURES.md:232](FEATURES.md#L232) 定義「滿 1,500 元」免基本運費；附加費仍應另收。
- 測試缺口：正好 1,500 元的邊界案例使用 `it.skip`，不會阻擋這項回歸。
- 最小建議：後端改為 `>=`，恢復邊界測試，覆蓋兩種配送及附加費組合。
- 歷史界線：`git diff 7b9e0fd..ad37c8e -- tests` 無差異；此跳過在初始提交已存在，不能歸因於本次 SubAgent 設定提交。更早歷史 UNCONFIRMED。

## R4：登入合併時未將會員既有數量降至新庫存

- 位置：[authRoutes.js:30](../src/routes/authRoutes.js#L30)。
- 觸發：會員車已有 5 件，庫存下降為 2 件，訪客車同商品有 1 件，再登入合併。
- 實際：`Math.min(5 + 1, 2)` 得到 2，但只在 `quantity > memberItem.quantity` 時更新；2 不大於 5，因此會員車仍保留 5，訪客車則被清空。
- 預期：依該函式 :12–13 的合併規則，數量須以目前庫存封頂。
- 影響：合併後超量，使用者結帳時才遇到庫存不足；不是已證實的超賣，因結帳仍有庫存檢查。
- 最小建議：處理新舊數量不同的情況，另明定庫存為 0 的策略，避免違反數量必須大於 0 的 DB 限制。
- 測試缺口：[cart.test.js:147](../tests/cart.test.js#L147) 只測註冊時會員尚無同商品；缺登入時會員既有量超過下降後庫存的案例。

## R5：缺少付款回應簽章時未拒絕

- 位置：[paymentService.js:10](../src/services/paymentService.js#L10)、[orderRoutes.js:518](../src/routes/orderRoutes.js#L518)。
- 觸發：QueryTradeInfo 回應 `TradeStatus=1`、交易號及金額相符，但省略或清空 `CheckMacValue`。
- 實際：`if (tradeInfo.CheckMacValue && !verifyCheckMacValue(...))` 只在簽章 truthy 時驗證；缺少簽章仍回 `true`，呼叫端可將 pending 訂單更新為 paid。
- 預期：[FEATURES.md:380](FEATURES.md#L380) 要求已付回應先驗簽，再核對交易號與金額；[TESTING.md:192](TESTING.md#L192) 也要求模擬成功回應帶簽章。
- 影響：與專案驗證規格不符。一般會員如何操控伺服器所收到的 HTTPS 上游回應仍為 UNCONFIRMED，不能宣稱可直接呼叫公開 API 偽造付款；本輪未驗證綠界真實協定或服務。
- 最小建議：依專案既定規格，缺少、空白或錯誤簽章均拒絕且保留 pending。
- 測試缺口：[order-checkout.integration.test.js:421](../tests/integration/order-checkout.integration.test.js#L421) 僅測錯誤簽章與錯誤金額，缺省略及空簽章。

## 首輪 test:unit（歷史 BLOCKED）

狀態：**BLOCKED（環境限制）**。由 test-runner 執行一次，沒有重跑或提權。

- 命令：`NODE_ENV=test DATABASE_PATH=:memory: npm run test:unit`
- 退出碼：`1`。
- 框架統計：7 個檔案，6 failed / 1 passed；55 個案例，12 failed / 12 passed / 31 skipped；另有 22 errors。
- 共通錯誤：測試伺服器綁定 socket 被環境拒絕，`listen EPERM`；Supertest 隨後出現 `Cannot read properties of null (reading 'port')`。這是環境阻斷，不能直接視為產品斷言失敗，也不能將 skipped 視為通過。

| 失敗位置 | 失敗項目（test 名稱） | 可能原因 |
| --- | --- | --- |
| `tests/auth.test.js:7` | should register a new user successfully | 共通 socket bind 阻斷 |
| `tests/auth.test.js:25` | should fail to register with duplicate email | 同上 |
| `tests/auth.test.js:36` | should login successfully | 同上 |
| `tests/auth.test.js:49` | should fail login with wrong password | 同上 |
| `tests/auth.test.js:60` | should get profile with valid token | 同上 |
| `tests/auth.test.js:75` | should fail to get profile without token | 同上 |
| `tests/auth.test.js:84` | should reject non-string credentials | 同上 |
| `tests/auth.test.js:101` | should return VALIDATION_ERROR for a malformed JSON body | 同上 |
| `tests/products.test.js:6` | 商品列表 | 同上 |
| `tests/products.test.js:21` | 商品分頁 | 同上 |
| `tests/products.test.js:30` | 商品詳情 | 同上 |
| `tests/products.test.js:42` | 不存在商品 | 同上 |

orders、cart、adminProducts、adminOrders 的 beforeAll 亦被 socket bind 阻斷，相關案例未完成。31 skipped 包含框架受阻後未執行的案例及現有運費 `it.skip`，不應全部解讀為刻意跳過。

## 首輪 test:integration（歷史 BLOCKED）

狀態：**BLOCKED（環境限制）**。由 test-runner 執行一次，沒有重跑或提權。

- 命令：`NODE_ENV=test DATABASE_PATH=:memory: npm run test:integration`
- 退出碼：`1`。
- 框架統計：1 個檔案 failed；10 個案例，9 failed / 1 passed / 0 skipped；另有 10 errors。
- 共通錯誤同 Unit：`listen EPERM` 及後續 Supertest 的 null port 錯誤，無法完成 HTTP 路徑驗證。

以下皆位於 `tests/integration/order-checkout.integration.test.js`，原因皆為測試伺服器 socket bind 遭環境拒絕：

| 失敗位置 | 失敗項目摘要 |
| --- | --- |
| :125 | 購物車頁入口 |
| :147 | 建立會員、購物車與訂單 |
| :253 | 庫存不足 |
| :282 | transaction rollback |
| :317 | 綠界 staging 表單產生 |
| :344 | mocked QueryTradeInfo 成功 |
| :384 | mocked unpaid |
| :402 | mocked query failure |
| :422 | paid response verification |

已核對兩組 Vitest 設定載入 `tests/setup/testEnvironment.js`，使用 `DATABASE_PATH=:memory:`；Integration 設定亦有專案 DB 前後快照檢查，付款查詢使用 fetch stub/mock。未發出真實綠界請求。

## 本機資料庫及來源檔保全

test-runner 以 Python 唯讀計算執行前後快照，下列每個檔案的存在狀態、大小、SHA256 與 `mtime_ns` 均一致。未宣稱已逐欄比較 DB 內容；此處證據為檔案位元組雜湊與 metadata。

| 檔案 | bytes | 前後一致的 SHA256 | 前後一致的 mtime_ns |
| --- | --- | --- | --- |
| `database.sqlite` | 4096 | `f1c1d714b195aa1795c50ed2db1795613d868a07340cbf0b1a563384fdfebdcf` | `1797220927015721953` |
| `database.sqlite-wal` | 94792 | `74388871b202e672bb69de12ee0d423be576d842f93e4552689649bcfc855f85` | `1797220927082482082` |
| `database.sqlite-shm` | 32768 | `0ff4477f16e3b47e7b93cea5ae07aad607f7d6fe99dc985d719fa85c41637f61` | `1797220927016210620` |

test-runner 執行測試前後回報沒有來源檔變更；最終工作目錄由主代理另行檢查，只允許新增本報告。

## 首輪範圍與限制

- 未執行 Acceptance、Playwright E2E、真實綠界付款或外部 API 驗證；均為 NOT TESTED。
- 公開付款表單及未實作 notify 是 [FEATURES.md:328](FEATURES.md#L328)、:354、:371 明訂的本機設計，本輪不列為缺陷。
- 靜態核對顯示建單交易包含訂單、品項快照、庫存與清車；付款狀態更新限制 pending，購物車操作具有 owner 條件。這些觀察不表示其他情境全部通過。
- 兩個現有提交之間沒有測試變更；目前找到一處 `it.skip`，未找到 `.only` 或 `.todo`。更早測試是否刪改無足夠歷史可判定。


## 修正與重新驗證（2026-12-14）

本輪依使用者授權修正 R1–R5、補測試、更新文件並提交推送 main。首輪 BLOCKED 紀錄保持原樣，不追溯改判。以下結果由主代理在修正後重新執行，並非首輪 test-runner 的結果。

| 問題 | 修正 | 回歸證據 |
| --- | --- | --- |
| R1 | 訂單詳情使用 findOrderForUser 綁定登入會員 | 另一會員存取回 404，data 為 null；本人原有測試仍通過 |
| R2 | PATCH 共用 parsePositiveInteger，寫入前拒絕不合法數量 | 訪客與會員模式測小數、0、負數、null、布林、陣列、物件與不合法字串；逐項比對該購物車完整 DB row 未變；整數字串仍可更新 |
| R3 | 免基本運費判斷改為 >=1500，恢復原 skip 案例 | 宅配/超商正好1500及偏遠/急件旗標組合，基本運費為0、附加費保留 |
| R4 | 合併數量不同即更新；庫存0時移除既有會員品項 | 登入時既有5件，庫存降至2或0，核對會員車最終數量/空車、訪客車清空、商品庫存不變 |
| R5 | 已付查詢回應缺少簽章直接拒絕 | 原 forgedResponses 額外覆蓋省略/空簽章；500 ECPAY_QUERY_ERROR 且訂單仍 pending；有效簽章成功流程仍通過 |

### test:unit（修正後）

- 命令：`NODE_ENV=test DATABASE_PATH=:memory: npm run test:unit`
- 退出碼：0；7 個檔案通過、62 個案例通過，無失敗或跳過。

### test:integration（修正後）

- 命令：`NODE_ENV=test DATABASE_PATH=:memory: npm run test:integration`
- 退出碼：0；1 個檔案通過、10 個案例通過，無失敗或跳過。
- 為解決首輪 listen EPERM，經權限審核後執行；沒有修改測試的連線方式或放寬斷言。使用記憶體 SQLite，綠界查詢為 mock，沒有執行 E2E/Acceptance 或真實付款。
- 兩組測試前後，database.sqlite、WAL、SHM 的存在狀態、SHA256、大小與 mtime_ns 均逐檔一致；其值亦與上方首輪快照一致。
- `.codex/agents` 三個設定與 AGENTS.md 已包含於既有 `ad37c8e`，本輪核對無待提交變更，會隨 main 的完整歷史一同保留；未為湊提交而修改代理設定。
- 修正計畫歸檔於 [plans/archive/ai-review-fixes.md](plans/archive/ai-review-fixes.md)。
