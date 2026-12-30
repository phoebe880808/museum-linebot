// 博物館卡片「城市紀念章」：左邊是城市印章，右下是可以撕開的三顆圓形按鈕
// 卡片的顏色由縣市決定，上方的小圖示由博物館的分類決定

import { shortTicket } from './ticket.js'

// LINE 只能顯示有公開網址的圖片，所以圖示放在 GitHub 儲存庫的 icons 資料夾
const ICON_BASE = 'https://raw.githubusercontent.com/phoebe880808/museum-linebot/main/icons/'

// 每張卡片都一樣的顏色
const BASE = {
  second: '#D3C4AE', // 第三顆按鈕
  background: '#FCFAF6', // 卡片底色
  title: '#36302B',
  text: '#554D46',
  label: '#70675F',
}

// 縣市 → 莫蘭迪配色。同一區用同一個色系，看顏色就大概知道在哪裡
// 四個顏色依序是：左邊色條、最深（印章、小標題、主要按鈕）、第二顆按鈕、按鈕區底色
const CITY_COLORS = {
  // 北部｜藍紫色系
  臺北市: ['#6E8CA6', '#486075', '#A4B5C4', '#DFE3E5'],
  新北市: ['#8A8FB4', '#545A84', '#B5B7CD', '#E4E4E8'],
  基隆市: ['#55727F', '#49626D', '#94A5AC', '#DADEDD'],
  桃園市: ['#A48FB2', '#6C557C', '#C5B7CB', '#EAE4E8'],
  新竹市: ['#9DB2C4', '#476176', '#C1CDD7', '#E8EBEB'],
  新竹縣: ['#75708F', '#5E5A72', '#A8A4B6', '#E0DEE1'],
  // 中部｜綠色系
  苗栗縣: ['#A3A46A', '#5E5F3A', '#C4C49F', '#E9E8D9'],
  臺中市: ['#7D9A74', '#4F6449', '#ADBEA5', '#E2E6DB'],
  彰化縣: ['#B9BE94', '#5C603A', '#D2D4B9', '#EEEDE2'],
  南投縣: ['#5B7B62', '#4A644F', '#98AB9A', '#DBE0D8'],
  雲林縣: ['#96B39A', '#48634C', '#BCCEBD', '#E7EBE3'],
  // 南部｜磚紅、橘黃色系
  嘉義市: ['#D0A38C', '#835036', '#E0C4B4', '#F2E8E0'],
  嘉義縣: ['#A3714F', '#7A543B', '#C4A58E', '#E9DED4'],
  臺南市: ['#C99F5C', '#785928', '#DCC196', '#F1E7D6'],
  高雄市: ['#B4736A', '#884D44', '#CFA69F', '#EDDED9'],
  屏東縣: ['#CB8A62', '#864F2C', '#DDB49A', '#F1E3D8'],
  // 東部｜青綠色系
  宜蘭縣: ['#6BA3A0', '#3E6462', '#A2C4C0', '#DEE8E4'],
  花蓮縣: ['#46787C', '#3B6568', '#8BA9AA', '#D7DFDD'],
  臺東縣: ['#93BDB8', '#3E6560', '#BBD4CF', '#E6EDE9'],
  // 離島｜玫瑰色系
  澎湖縣: ['#BC869C', '#874B63', '#D4B2BE', '#EEE2E3'],
  金門縣: ['#8F6478', '#775364', '#B89DA8', '#E5DBDC'],
  連江縣: ['#CFAAB8', '#854B61', '#E0C8CF', '#F2E9E9'],
}
const NO_CITY = ['#A48E77', '#6F5A47', '#C5B7A7', '#EAE4DC'] // 沒有縣市資料的館

export const colorOf = (city) => {
  const [side, deep, main, light] = CITY_COLORS[city] || NO_CITY
  return { ...BASE, side, deep, main, light }
}

// 分類 → 小圖示；沒看過的分類就用「綜合與其他」的星星
const TYPE_ICONS = {
  歷史與人文: 'history',
  藝術與工藝: 'art',
  自然與科學: 'nature',
  綜合與其他: 'mix',
}
export const iconOf = (type) => TYPE_ICONS[type] || 'mix'

// ---- Google 地圖連結（不需要金鑰）----

const MAPS = 'https://www.google.com/maps'

// 館的位置：有座標用座標，沒有就用名稱加地址
const position = (museum) =>
  museum.lat !== null && museum.lng !== null
    ? `${museum.lat},${museum.lng}`
    : `${museum.name} ${museum.address}`

// 從使用者目前的位置出發。mode：driving 自駕、transit 大眾運輸
export const directionsUrl = (museum, mode) =>
  `${MAPS}/dir/?api=1&destination=${encodeURIComponent(position(museum))}&travelmode=${mode}`

// 館附近的停車場、美食
export const nearbyUrl = (museum, word) => {
  const name = museum.name.replace(/[（(/].*$/, '').trim()
  return `${MAPS}/search/?api=1&query=${encodeURIComponent(`${word} ${name} ${museum.city}`.trim())}`
}

// 從第一站開到最後一站，中間的館是中途點
// fromHere 是 true 時改從使用者目前的位置出發，第一站也變成中途點
export const routeUrl = (museums, fromHere = false) => {
  const points = museums.map(position).map(encodeURIComponent)
  const middle = points.slice(fromHere ? 0 : 1, -1).join('%7C')
  return (
    `${MAPS}/dir/?api=1${fromHere ? '' : `&origin=${points[0]}`}&destination=${points.at(-1)}` +
    `${middle && `&waypoints=${middle}`}&travelmode=driving`
  )
}

// ---- Flex Message 的小零件 ----

const text = (value, size, color, more) => ({ type: 'text', text: value, size, color, ...more })
const box = (layout, contents, more) => ({ type: 'box', layout, contents, ...more })
const icon = (name, size) => ({ type: 'image', url: `${ICON_BASE}${name}.png`, size, flex: 0 })

// 圓形：城市印章和按鈕都用它
const circle = (contents, size, color, more) =>
  box('vertical', contents, {
    width: `${size}px`,
    height: `${size}px`,
    cornerRadius: `${size / 2}px`,
    backgroundColor: color,
    justifyContent: 'center',
    ...more,
  })

// 撕線：用圖片畫虛線（用很多小方塊拼的話，10 張卡片會超過 LINE 一則訊息 50 KB 的上限）
const tearLine = {
  type: 'image',
  url: `${ICON_BASE}tear.png`,
  size: 'full',
  aspectRatio: '122:1',
}
const tearLineSide = {
  ...icon('tear-side', '28px'),
  aspectRatio: '1:3',
  position: 'absolute', // 疊在按鈕格子的左邊緣，不佔空間，按鈕才會平均分配
  offsetTop: '1px',
  offsetStart: '0px',
}

// 「地址 ○○○」這樣的一列；內容是空的就不顯示
const infoRow = (label, value, color, maxLines) => {
  if (!value) return null
  const more = { wrap: true, flex: 1 }
  if (maxLines) more.maxLines = maxLines
  return box(
    'baseline',
    [text(label, 'xs', color.label, { flex: 0 }), text(value, 'xs', color.text, more)],
    { spacing: '10px' },
  )
}

// ---- 卡片的三個區塊 ----

// 左邊：城市印章，例如「高雄」
const citySide = (city, color) => {
  const { side, deep } = color
  const words = [...(city || '全臺').slice(0, 2)].map((word) =>
    text(word, 'md', deep, { align: 'center', weight: 'bold' }),
  )
  const stamp = circle(words, 55, '#FBF7EF', { borderWidth: '2px', borderColor: deep })
  return box('vertical', [stamp], {
    width: '69px',
    backgroundColor: side,
    justifyContent: 'center',
    alignItems: 'center',
  })
}

// 右上：圖示、小標題、標題、英文名稱，和一列一列的資訊
const infoArea = ({ topIcon, tag, title, subtitle, rows }, color) => {
  const center = { align: 'center', wrap: true }
  const contents = [
    icon(topIcon, '45px'),
    text(tag, 'xs', color.deep, { ...center, weight: 'bold' }),
    text(title, 'lg', color.title, { ...center, weight: 'bold', margin: '2px' }),
  ]
  if (subtitle) contents.push(text(subtitle, 'xs', color.label, { ...center, wrap: false }))

  const lines = rows
    .map(([label, value, maxLines]) => infoRow(label, value, color, maxLines))
    .filter(Boolean)
  if (lines.length) contents.push(box('vertical', lines, { spacing: '4px', margin: '6px' }))

  return box('vertical', contents, {
    flex: 1,
    paddingAll: '10px',
    paddingStart: '22px',
    paddingEnd: '22px',
  })
}

// 右下：圓形按鈕，中間用直的撕線隔開
// 按鈕有 uri 就打開網址，有 text 就替使用者送出那段文字
const buttonArea = (buttons, color) => {
  const circleColors = [color.deep, color.main, color.second, color.side]

  const contents = buttons.map(({ label, icon: name, uri, text: words }, i) =>
    box(
      'vertical',
      [
        i > 0 && tearLineSide,
        circle([icon(name, '35px')], 50, circleColors[i]),
        text(label, 'xs', color.text, { align: 'center', margin: '3px' }),
      ].filter(Boolean),
      {
        action: uri ? { type: 'uri', label, uri } : { type: 'message', label, text: words },
        alignItems: 'center',
        paddingTop: '7px',
        paddingBottom: '7px',
      },
    ),
  )
  return box('horizontal', contents, { backgroundColor: color.light })
}

// 把三個區塊組成一張卡片
const cardBubble = (type, city, info, buttons) => {
  const color = colorOf(city)
  const right = box(
    'vertical',
    [infoArea({ topIcon: iconOf(type), ...info }, color), tearLine, buttonArea(buttons, color)],
    { flex: 1 },
  )
  return {
    type: 'bubble',
    size: 'giga', // LINE 只有固定級距：mega 約 300、giga 最寬（實際寬度跟著手機螢幕）
    body: box('horizontal', [citySide(city, color), right], { paddingAll: '0px' }),
    styles: { body: { backgroundColor: color.background } },
  }
}

const tagOf = (museum) => [museum.type, museum.city].filter(Boolean).join('｜')

// ---- 博物館卡片和交通美食小卡 ----

// 博物館卡片。rows 是每一列的 [標題, 內容, 最多幾行]
// 沒給 rows 就顯示地址、電話、門票；top 是要加在最上面的列，例如距離
export const museumBubble = (museum, { top = [], rows } = {}) => {
  const basic = [
    ['地址', museum.address, 2],
    ['電話', museum.phone],
    ['門票', shortTicket(museum.ticket), 1],
  ]
  const info = {
    tag: tagOf(museum),
    title: museum.name,
    subtitle: museum.nameEng,
    rows: [...top, ...(rows || basic)],
  }
  // 沒有官網或電話的館，就少一顆按鈕
  const buttons = [
    { label: '交通美食', icon: 'map', text: `交通美食 ${museum.name}` },
    { label: '官方網站', icon: 'web', uri: museum.website },
    { label: '撥打電話', icon: 'tel', uri: museum.tel },
  ].filter((button) => button.text || button.uri)
  return cardBubble(museum.type, museum.city, info, buttons)
}

// 交通美食小卡：四顆按鈕都會打開 Google 地圖
export const travelBubble = (museum) =>
  cardBubble(
    museum.type,
    museum.city,
    { tag: '交通美食', title: museum.name, rows: [['地址', museum.address, 2]] },
    [
      { label: '自駕', icon: 'car', uri: directionsUrl(museum, 'driving') },
      { label: '大眾運輸', icon: 'bus', uri: directionsUrl(museum, 'transit') },
      { label: '停車場', icon: 'parking', uri: nearbyUrl(museum, '停車場') },
      { label: '附近美食', icon: 'food', uri: nearbyUrl(museum, '美食') },
    ],
  )

// ---- 半日順遊的第一張：逛館地圖 ----
// 故意不用城市印章和圓形按鈕，讓使用者一眼看出這是排好的路線，不是另一間館

export const kmText = (km) => (km < 0.1 ? '不到 0.1 公里' : `約 ${km.toFixed(1)} 公里`)

// 一站：圓形號碼加館名
const stopRow = (museum, number, color) =>
  box(
    'horizontal',
    [
      circle(
        [text(`${number}`, 'sm', '#FFFFFF', { align: 'center', weight: 'bold' })],
        30,
        color.deep,
      ),
      text(museum.name, 'md', color.title, { weight: 'bold', wrap: true, maxLines: 2, flex: 1 }),
    ],
    { spacing: '12px', alignItems: 'center' },
  )

// 兩站中間：直線加距離
const legRow = (km, color) => {
  const line = box('vertical', [], { width: '4px', backgroundColor: color.side })
  return box(
    'horizontal',
    [
      box('horizontal', [line], { width: '30px', height: '22px', justifyContent: 'center' }),
      text(kmText(km), 'xs', color.label, { flex: 1 }),
    ],
    { spacing: '12px', alignItems: 'center' },
  )
}

// 長方形大按鈕，打開 Google 地圖的整段路線
const routeButton = (uri, color) =>
  box(
    'horizontal',
    [icon('car', '30px'), text('打開整段路線', 'md', '#FFFFFF', { weight: 'bold', flex: 0 })],
    {
      action: { type: 'uri', label: '打開整段路線', uri },
      backgroundColor: color.deep,
      cornerRadius: '10px',
      height: '48px',
      margin: '12px',
      spacing: '8px',
      justifyContent: 'center',
      alignItems: 'center',
    },
  )

// 上面是手繪地圖（2 站和 3 站各一張圖），下面是每一站和距離
export const tourBubble = (stops, city, fromHere = false) => {
  const color = colorOf(city)
  const uri = routeUrl(
    stops.map(({ museum }) => museum),
    fromHere,
  )

  const map = {
    type: 'image',
    url: `${ICON_BASE}route-${stops.length}.png`,
    size: 'full',
    aspectRatio: '1040:440',
    aspectMode: 'cover',
  }
  const rows = stops.flatMap(({ museum, km }, i) => {
    const stop = stopRow(museum, i + 1, color)
    return i ? [legRow(km, color), stop] : [stop]
  })
  const contents = [
    text(`${city}逛館地圖`, 'lg', color.deep, { weight: 'bold' }),
    box('vertical', rows, { margin: '10px' }),
    routeButton(uri, color),
  ]
  const info = box('vertical', contents, {
    paddingAll: '12px',
    paddingStart: '20px',
    paddingEnd: '20px',
  })
  return {
    type: 'bubble',
    size: 'giga',
    body: box('vertical', [map, info], { paddingAll: '0px' }),
    styles: { body: { backgroundColor: color.background } },
  }
}

// ---- 半日順遊的最後一張：整張卡片就是「換一組」按鈕 ----

export const againBubble = (city, fromHere = false) => {
  const color = colorOf(city)
  const label = fromHere ? `看${city}其他路線` : '換一組'
  const white = { align: 'center', weight: 'bold' }
  const contents = [
    circle([icon('again', '60px')], 96, color.light, { alignItems: 'center' }),
    text('不喜歡這條路線？', 'sm', '#FFFFFF', { ...white, margin: '14px' }),
    text(label, 'xl', '#FFFFFF', white),
  ]
  return {
    type: 'bubble',
    size: 'giga', // 同一排卡片的寬度必須一樣
    body: box('vertical', contents, {
      action: { type: 'message', label, text: `${city} 順遊` },
      paddingAll: '20px',
      justifyContent: 'center',
      alignItems: 'center',
    }),
    styles: { body: { backgroundColor: color.deep } },
  }
}
