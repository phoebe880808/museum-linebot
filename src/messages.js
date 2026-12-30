// LINE 訊息：博物館卡片輪播、說明、快速回覆按鈕（卡片的樣子在 cards.js）
import { againBubble, kmText, museumBubble, tourBubble, travelBubble } from './cards.js'
import { showKind } from './exhibitions.js'

// LINE 規定：一則輪播最多 12 張卡片，這裡最多顯示 10 張
export const MAX_CARDS = 10

// 快速回覆按鈕（對話框下方，LINE 規定最多 13 個）。words 是按下後送出的文字
const quickButton = (label, words = label) => ({
  type: 'action',
  action: { type: 'message', label, text: words },
})
// 位置按鈕：按下後打開地圖，使用者選好位置就會傳給機器人
const locationButton = (label) => ({ type: 'action', action: { type: 'location', label } })

const MENU_BUTTONS = [
  ...['附近的博物館', '縣市查詢', '主題探索', '半日順遊', '銅板看館', '現正展出', '說明'].map(
    (word) => quickButton(word),
  ),
]

// 讓一則訊息帶著快速回覆按鈕；沒給 choices 就用主選單
// choices 的每一項是 [按鈕名稱, 送出的文字]，或 { location: 位置按鈕的名稱 }
export const withQuickReply = (message, choices) => ({
  ...message,
  quickReply: {
    items: choices?.length
      ? choices
          .slice(0, 13)
          .map((choice) =>
            choice.location ? locationButton(choice.location) : quickButton(...choice),
          )
      : MENU_BUTTONS,
  },
})

export const textMessage = (text) => ({ type: 'text', text })

const shorten = (text, max) => (text.length > max ? `${text.slice(0, max - 1)}…` : text)

const carousel = (bubbles, altText) => ({
  type: 'flex',
  altText: shorten(altText, 400),
  contents: { type: 'carousel', contents: bubbles },
})

// 多間博物館 → 一則可以左右滑動的輪播訊息
// items 的每一項是 { museum, top, rows }，top 和 rows 可以省略（說明在 cards.js）
export const museumCarousel = (items, altText) =>
  carousel(
    items.slice(0, MAX_CARDS).map(({ museum, top, rows }) => museumBubble(museum, { top, rows })),
    altText,
  )

export const travelMessage = (museum) =>
  withQuickReply(carousel([travelBubble(museum)], `怎麼去「${museum.name}」、附近吃什麼`))

// 附近的館：卡片最上面加一列距離
export const nearbyCarousel = (items, altText) =>
  museumCarousel(
    items.map(({ museum, km, rows }) => ({ museum, rows, top: [['距離', kmText(km)]] })),
    altText,
  )

const firstStop = (km) => (km === undefined ? '從這裡出發' : `離你${kmText(km)}`)

// 半日順遊：第一張是逛館地圖，中間每站一張卡片，最後是「換一組」
// 從使用者附近出發時，fromYou 是離第一站幾公里
export const tourCarousel = (stops, { city, fromYou }, altText) =>
  carousel(
    [
      tourBubble(stops, city, fromYou !== undefined),
      ...stops.map(({ museum, km }, i) =>
        museumBubble(museum, {
          top: [[`第 ${i + 1} 站`, i ? `離上一站${kmText(km)}` : firstStop(fromYou)]],
        }),
      ),
      againBubble(city, fromYou !== undefined),
    ],
    altText,
  )

// 現正展出：卡片改列展覽名稱，一間館最多 3 檔
const MAX_SHOWS = 3
const showRow = (show) => {
  const kind = showKind(show)
  const end = kind === '特展' && !show.unsure ? `（到 ${show.end}）` : ''
  return [kind, `${shorten(show.title, 40)}${end}`, 3]
}
export const showRows = (shows) => {
  const rows = shows.slice(0, MAX_SHOWS).map(showRow)
  const more = shows.length - MAX_SHOWS
  if (more > 0) rows.push(['其他', `還有 ${more} 檔，請看官方網站`])
  return rows
}

export const helpMessage = (prefix = '') =>
  withQuickReply(
    textMessage(
      [
        prefix,
        '🏛️ 館你去哪可以幫你找全台的博物館：',
        '',
        '・打字找：館名、地名或縣市，例如「鐵道」「左營」「台北」',
        '・附近的博物館：傳送位置，找最近的 5 間',
        '・主題探索：工藝、古蹟、動植物等主題',
        '・半日順遊：排 3 間距離近的館',
        '・銅板看館：100 元以下或免費',
        '・現正展出：今天有展覽的館',
        '　（後面四項都可以選縣市，或找你附近的）',
        '・想不到要去哪，可以打「熱門」或「推薦」',
        '',
        '也可以直接點下方的按鈕 👇',
      ]
        .filter((line, index) => line || index > 0)
        .join('\n'),
    ),
  )

export const notFoundMessage = (text) =>
  withQuickReply(
    textMessage(
      `找不到和「${shorten(text, 30)}」有關的博物館 😢\n換個關鍵字，或點下方按鈕試試看。`,
    ),
  )

export const errorMessage = () => textMessage('博物館資料暫時連不上，請過一下子再試一次 🙏')
