# 館你去哪 LINE 機器人

查詢全台博物館的 LINE 機器人。可以找附近、縣市或主題的館，排半日順遊，看便宜的館和正在展出的展覽，也能一鍵查交通和附近美食。

## 加入好友

- 好友 ID：**@請填入你的好友ID**
- 掃描 QR Code 加入：

![加入好友 QR Code](images/qrcode.png)

## 使用說明

### 六格選單

| 按鈕         | 功能                                                                             |
| ------------ | -------------------------------------------------------------------------------- |
| 附近的博物館 | 傳送位置，找最近的 5 間，並顯示距離                                              |
| 縣市查詢     | 先選北、中、南、東部或離島，再選縣市                                             |
| 主題探索     | 美術館、工藝陶瓷、考古古蹟、動物植物等 9 個主題，加上 4 個大分類；可選縣市或附近 |
| 半日順遊     | 選縣市或附近，排 3 間距離近的館，第一張是逛館地圖，標出每段距離並可打開整段路線  |
| 銅板看館     | 一般票 100 元以下或免費的館，由便宜到貴；可選縣市或附近                          |
| 現正展出     | 今天有展覽的館，特展排前面；可選縣市或附近                                       |

### 也可以直接打字

| 你傳什麼                                                               | 機器人回什麼                         |
| ---------------------------------------------------------------------- | ------------------------------------ |
| 名稱或地名，例如「鐵道」「故宮」「左營」                               | 名稱、英文名稱或地址符合的博物館     |
| 縣市，例如「台北」「高雄市」「新竹」                                   | 該縣市的博物館（「台」「臺」都可以） |
| 縣市加功能，例如「高雄 順遊」「台北 銅板」「臺中 展覽」「臺南 美術館」 | 只看那個縣市                         |
| 「熱門」「推薦」                                                       | 點閱數最高的 10 間、隨機推薦 1 間    |
| 「說明」                                                               | 使用方式和快速按鈕                   |

每張卡片都有「交通美食」按鈕，按下後可以用 Google 地圖查自駕路線、大眾運輸、停車場和附近美食。有官網或電話的博物館，也可以直接開啟官網、撥打電話。結果超過 10 間時，顯示前 10 間。

卡片的顏色依縣市決定，22 個縣市都不同，同一區用同一個色系：

| 區域 | 色系       |
| ---- | ---------- |
| 北部 | 藍紫       |
| 中部 | 綠         |
| 南部 | 磚紅、橘黃 |
| 東部 | 青綠       |
| 離島 | 玫瑰       |

卡片上方的小圖示依博物館的分類決定：歷史與人文是小博物館，藝術與工藝是調色盤，自然與科學是小種子，綜合與其他是小星星。

## 資料來源

| 資料         | 提供單位                                                   | 網址                                                                                                |
| ------------ | ---------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| 博物館       | 文化部（[dataset 6242](https://data.gov.tw/dataset/6242)） | <https://cloud.culture.tw/frontsite/trans/emapOpenDataAction.do?method=exportEmapJson&typeId=H>     |
| 展覽資訊     | 文化部（[dataset 6012](https://data.gov.tw/dataset/6012)） | <https://cloud.culture.tw/frontsite/trans/SearchShowAction.do?method=doFindTypeJ&category=6>        |
| 故宮當期展覽 | 國立故宮博物院                                             | <https://odapi.npm.gov.tw/data/open/api/v1/exhibition/current.json>                                 |
| 科博館特展   | 國立自然科學博物館                                         | <https://www.nmns.edu.tw/backend/opendata/Exhibition/list?key=571fe588-7dae-4cab-8805-8143f910d88a> |
| 科工館展覽   | 國立科學工藝博物館                                         | <https://www.nstm.gov.tw/OpenDataRoute/8d2ebef5-cf0e-44b7-ae63-513ba3805865?format=json>            |

機器人用 [axios](https://github.com/axios/axios) 對上面的網址發送 HTTP 請求取得最新資料，抓到的資料在記憶體保留 1 小時，不讀取本機檔案。某個展覽來源連不上時，其他來源仍會照常顯示。

交通路線和附近美食使用 [Google 地圖網址](https://developers.google.com/maps/documentation/urls/get-started)，不需要金鑰。

## 使用技術

- Node.js
- [linebot](https://www.npmjs.com/package/linebot)：接收與回覆 LINE 訊息
- axios：取得開放資料
- dotenv：讀取環境變數
- LINE Flex Message、Quick Reply、Rich Menu、位置訊息
- 部署：Render

## 專案結構

```text
museum-linebot/
├── index.js            啟動機器人，接收訊息並回覆
├── src/
│   ├── museumApi.js    用 axios 取得資料、整理欄位、快取
│   ├── exhibitions.js  用 axios 取得四個展覽來源，合併後和博物館配對
│   ├── search.js       關鍵字、縣市、主題、附近、順遊路線、銅板看館
│   ├── cards.js        卡片的樣式、依縣市決定配色、依分類決定圖示、Google 地圖連結
│   ├── menu.js         六格選單的設定
│   ├── memory.js       記住使用者正在看的功能，按「附近」時才知道要找什麼
│   ├── ticket.js       把很長的門票說明整理成一句話
│   ├── messages.js     卡片輪播、說明、快速回覆按鈕
│   └── reply.js        依照使用者的訊息決定回覆內容
├── images/menu.png    六格選單的圖片（自己繪製）
├── icons/              卡片用的小圖示、撕線和逛館地圖（自己繪製）
├── scripts/
│   ├── check-data.js   檢查能不能取得資料（npm run check）
│   └── setup-menu.js   把六格選單裝到 LINE 官方帳號（npm run menu）
└── tests/              自動化測試（npm test）
```

## 在自己的電腦執行

1. 安裝套件：`npm install`
2. 複製 `.env.example` 為 `.env`，填入 LINE Developers 的 `CHANNEL_ID`、`CHANNEL_SECRET`、`CHANNEL_ACCESS_TOKEN`
3. 檢查資料來源：`npm run check`
4. 執行測試：`npm test`
5. 安裝六格選單（只要執行一次）：`npm run menu`
6. 啟動：`npm run dev`

## 注意事項

- 機器人部署在 Render 免費方案，閒置 15 分鐘後會休眠。休眠後的第一則訊息需要約 1 分鐘喚醒，如果沒有回應，請稍等後再傳一次。
- 展覽資料來自公開資料，各館更新速度不同，展期請以官網為準。
- 半日順遊的距離是直線距離，實際路程會更長。
- 「📍 附近」按鈕只能在手機版 LINE 使用。機器人只用這次的位置計算距離，不會儲存。
- 開放資料中有少數博物館沒有座標，不會出現在「附近的博物館」結果中。
