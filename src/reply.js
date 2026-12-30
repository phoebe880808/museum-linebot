// 決定要回覆什麼：收到文字或位置 → 回傳要送出的 LINE 訊息陣列
import {
  REGIONS,
  THEMES,
  cheapMuseums,
  countByCity,
  findCategory,
  findCities,
  nearest,
  planTour,
  planTourNear,
  popular,
  randomPick,
  searchByCategory,
  searchByCities,
  searchByKeyword,
  searchByTheme,
  tourCities,
} from './search.js'
import { museumsOnShow } from './exhibitions.js'
import {
  MAX_CARDS,
  helpMessage,
  museumCarousel,
  nearbyCarousel,
  notFoundMessage,
  showRows,
  textMessage,
  tourCarousel,
  travelMessage,
  withQuickReply,
} from './messages.js'

const HELP_WORDS = ['說明', '使用說明', '幫助', 'help', '?', '？', '你好', '嗨', 'hi']
const CATEGORIES = ['歷史與人文', '藝術與工藝', '自然與科學', '綜合與其他']
const NEARBY = { location: '📍 附近' } // 按下後打開地圖，把位置傳給機器人
const NEARBY_COUNT = 5

// 一段說明文字 + 卡片（快速回覆按鈕放在最後一則，LINE 才會顯示）
const cardReply = (summary, cards, choices) => [
  textMessage(summary),
  withQuickReply(cards, choices),
]
const listReply = (summary, museums) =>
  cardReply(
    summary,
    museumCarousel(
      museums.map((museum) => ({ museum })),
      summary,
    ),
  )
// 只問一句話，讓使用者按按鈕選
const askReply = (question, choices) => [withQuickReply(textMessage(question), choices)]

const countText = (total, order = '依熱門程度') =>
  total > MAX_CARDS ? `共 ${total} 間，${order}顯示前 ${MAX_CARDS} 間：` : `共 ${total} 間：`

// ---- 縣市查詢、主題探索的第一層按鈕 ----

const askRegion = () =>
  askReply(
    '📍 想找哪一區的博物館？',
    Object.keys(REGIONS).map((region) => [region, region]),
  )

const askCity = (region, museums) => {
  const inRegion = museums.filter(({ city }) => REGIONS[region].includes(city))
  return askReply(
    `📍 ${region}有這些縣市，數字是館數：`,
    countByCity(inRegion).map(([city, count]) => [`${city} ${count}`, city]),
  )
}

const askTheme = () =>
  askReply(
    '🔎 想看哪一種博物館？\n前面是主題，後面四個是大分類。',
    [...Object.keys(THEMES), ...CATEGORIES].map((name) => [name, name]),
  )

// ---- 可以選縣市、也可以找附近的功能：銅板、展覽、各種主題和分類 ----

// 每個功能整理成同一種格式。items 是 [{ museum, rows }]，rows 可以省略
// start 是回到「想看哪裡的？」要送出的文字
const getTopic = async (name, museums, getShows) => {
  const toItems = (list) => list.map((museum) => ({ museum }))
  if (name === '銅板') {
    return {
      name,
      start: '銅板看館',
      title: '🪙 銅板看館',
      note: '一般票 100 元以下或免費，沒有票價資料的館不會列入。',
      order: '由便宜到貴',
      items: toItems(cheapMuseums(museums)),
    }
  }
  if (name === '展覽') {
    return {
      name,
      start: '現正展出',
      title: '🖼️ 今天有展覽的館',
      note: '依文化部與各館公開資料，展期請以官網為準。',
      order: '特展優先',
      items: museumsOnShow(museums, await getShows()).map(({ museum, shows }) => ({
        museum,
        rows: showRows(shows),
      })),
    }
  }
  const isTheme = Object.hasOwn(THEMES, name)
  return {
    name,
    start: name,
    title: isTheme ? `🔎 「${name}」主題` : `🏷️ 「${name}」類`,
    items: toItems(isTheme ? searchByTheme(museums, name) : searchByCategory(museums, name)),
    isTheme: true,
  }
}

const noItems = (topic) =>
  askReply(
    topic.name === '展覽'
      ? '目前查無登錄的展覽，請從卡片的「官方網站」查看 🙏'
      : `${topic.title}：資料裡目前沒有符合的館 😢`,
  )

// 想看哪裡的？附近、全部，或選縣市。LINE 最多 13 個按鈕，縣市太多就分兩頁
const CITY_PAGE = 10
const askWhere = (topic, question, more = false) => {
  if (!topic.items.length) return noItems(topic)
  const counts = countByCity(topic.items.map(({ museum }) => museum))
  const paged = counts.length > CITY_PAGE + 1
  const cities = paged ? counts.slice(more ? CITY_PAGE : 0, more ? undefined : CITY_PAGE) : counts

  const choices = [NEARBY]
  if (!more) choices.push([`全部 ${topic.items.length}`, `全部 ${topic.name}`])
  choices.push(...cities.map(([city, count]) => [`${city} ${count}`, `${city} ${topic.name}`]))
  if (paged && !more) choices.push(['更多縣市', `更多縣市 ${topic.name}`])
  return askReply(question, choices)
}

const askTopic = (topic) =>
  askWhere(
    topic,
    `${topic.title}，共 ${topic.items.length} 間。\n${topic.note ? `${topic.note}\n` : ''}想看哪裡的？`,
  )

// 看完結果之後的按鈕
const afterTopic = (topic) => [
  NEARBY,
  ['換縣市', topic.start],
  ...(topic.isTheme ? [['換主題', '主題探索']] : []),
  ['說明', '說明'],
]

// cities 是 null 就看全部
const topicReply = (topic, cities) => {
  const items = cities
    ? topic.items.filter(({ museum }) => cities.includes(museum.city))
    : topic.items
  if (!items.length) {
    const place = cities ? cities.join('、') : ''
    return askWhere(topic, `${topic.title}：資料裡沒有${place}的館 😢\n換個地方看看：`)
  }
  const place = cities ? cities.join('、') : '全部'
  const summary = `${topic.title}｜${place}\n${countText(items.length, topic.order)}`
  return cardReply(
    topic.note ? `${summary}\n${topic.note}` : summary,
    museumCarousel(items, summary),
    afterTopic(topic),
  )
}

const topicNearby = (topic, lat, lng) => {
  const near = nearest(
    topic.items.map(({ museum }) => museum),
    lat,
    lng,
    NEARBY_COUNT,
  )
  if (!near.length) return noItems(topic)
  const items = near.map(({ museum, km }) => ({
    ...topic.items.find((item) => item.museum === museum),
    km,
  }))
  const summary = `${topic.title}｜你的附近\n離你最近的 ${items.length} 間：`
  return cardReply(
    topic.note ? `${summary}\n${topic.note}` : summary,
    nearbyCarousel(items, summary),
    afterTopic(topic),
  )
}

// ---- 半日順遊 ----

const tourButtons = (museums) => [
  NEARBY,
  ...tourCities(museums).map((city) => [city, `${city} 順遊`]),
]
const TOUR_NOTE = '距離是直線距離，出發前請先確認開放時間。'

const tourReply = (cities, museums) => {
  const stops = planTour(museums, cities)
  if (stops.length < 2) {
    return askReply(
      `${cities.join('、')}附近的館太少，排不成順遊 😢 換一個試試：`,
      tourButtons(museums),
    )
  }
  const city = stops[0].museum.city
  const summary = `🎒 ${city}半日順遊，排了 ${stops.length} 間館。\n${TOUR_NOTE}`
  return cardReply(summary, tourCarousel(stops, { city }, summary), [
    NEARBY,
    ['換縣市', '半日順遊'],
    ['說明', '說明'],
  ])
}

const tourNearby = (lat, lng, museums) => {
  const { stops, km } = planTourNear(museums, lat, lng)
  if (stops.length < 2) {
    return askReply('你附近 15 公里內的館太少，排不成順遊 😢 換一個試試：', tourButtons(museums))
  }
  const city = stops[0].museum.city
  const summary = `🎒 從你的附近出發，排了 ${stops.length} 間館。\n${TOUR_NOTE}`
  return cardReply(summary, tourCarousel(stops, { city, fromYou: km }, summary), [
    NEARBY,
    ['換縣市', '半日順遊'],
    ['說明', '說明'],
  ])
}

const travelReply = (name, museums) => {
  const museum = museums.find((m) => m.name === name) || searchByKeyword(museums, name)[0]
  return museum ? [travelMessage(museum)] : [notFoundMessage(name)]
}

// ---- 看懂使用者打的字 ----

const TOPIC_WORDS = {
  順遊: '順遊',
  半日順遊: '順遊',
  銅板: '銅板',
  銅板看館: '銅板',
  展覽: '展覽',
  現正展出: '展覽',
}

// 「銅板看館」→ 銅板、「歷史」→ 歷史與人文、「美術館」→ 美術館；不是功能就回傳空字串
const findTopic = (word) => {
  if (Object.hasOwn(TOPIC_WORDS, word)) return TOPIC_WORDS[word]
  return Object.hasOwn(THEMES, word) ? word : findCategory(word)
}

// 「高雄 順遊」「台北銅板」「全部 美術館」：地方加功能（主題前面要有空格，才不會和館名搞混）
const findPlaceAndTopic = (input) => {
  const match = input.match(/^(.+?)\s*(順遊|銅板|展覽)$/) || input.match(/^(\S+)\s+(\S+)$/) || []
  const [, place = '', word = ''] = match
  const name = findTopic(word)
  if (!name) return null
  if (['全部', '附近', '更多縣市'].includes(place)) return { name, place, cities: null }
  const cities = findCities(place)
  return cities.length ? { name, place: '縣市', cities } : null
}

const askLocation = () => askReply('🧭 按下方的「📍 附近」，把位置傳給我：', [NEARBY])

// getShows：取得展覽資料的函式，只有查展覽時才會用到
// remember：記住使用者正在看的功能，之後收到位置時會用到（見 memory.js）
export const replyToText = async (text, museums, { getShows, remember = () => {} }) => {
  const input = (text || '').trim()
  remember('') // 先清掉上一個功能，下面看懂新的功能時再記

  if (!input || HELP_WORDS.includes(input.toLowerCase())) return [helpMessage()]

  if (input === '附近' || input === '附近的博物館') return askLocation()
  if (input === '縣市' || input === '縣市查詢') return askRegion()
  if (Object.hasOwn(REGIONS, input)) return askCity(input, museums)
  if (['主題', '主題探索', '分類', '分類查詢'].includes(input)) return askTheme()

  // 只說功能：問想看哪裡；地方加功能：直接回覆結果
  const command = findPlaceAndTopic(input) || { name: findTopic(input), place: '' }
  const { name, place, cities } = command
  if (name) {
    remember(name)
    if (place === '附近') return askLocation()
    if (name === '順遊') {
      return cities
        ? tourReply(cities, museums)
        : askReply('🎒 想在哪裡玩半天？', tourButtons(museums))
    }
    const topic = await getTopic(name, museums, getShows)
    if (!place) return askTopic(topic)
    if (place === '更多縣市') return askWhere(topic, `${topic.title}\n其他縣市：`, true)
    return topicReply(topic, cities)
  }

  const travel = input.match(/^交通美食\s+(.+)$/)
  if (travel) return travelReply(travel[1], museums)

  if (input === '熱門') {
    return listReply('👑 最多人查看的 10 間博物館：', popular(museums))
  }

  if ((input === '推薦' || input === '隨機') && museums.length) {
    const museum = randomPick(museums)
    return listReply(`🎲 今天推薦你去「${museum.name}」！`, [museum])
  }

  const inputCities = findCities(input)
  if (inputCities.length) {
    const result = searchByCities(museums, inputCities)
    if (result.length) {
      return listReply(`📍 ${inputCities.join('、')}的博物館${countText(result.length)}`, result)
    }
  }

  const result = searchByKeyword(museums, input)
  if (result.length) {
    return listReply(`🔍 和「${input}」有關的博物館${countText(result.length)}`, result)
  }

  if (inputCities.length) {
    return askReply(
      `資料裡目前沒有${inputCities.join('、')}的博物館 😢\n可以試試附近縣市，或點下方按鈕。`,
    )
  }

  return [notFoundMessage(input)]
}

// topic 是使用者剛才在看的功能；空字串就找附近的所有博物館
export const replyToLocation = async (lat, lng, museums, { topic = '', getShows } = {}) => {
  if (topic === '順遊') return tourNearby(lat, lng, museums)
  if (topic) return topicNearby(await getTopic(topic, museums, getShows), lat, lng)

  const items = nearest(museums, lat, lng, NEARBY_COUNT)
  if (!items.length) return [notFoundMessage('你的位置附近')]
  const summary = `🧭 離你最近的 ${items.length} 間博物館：`
  return cardReply(summary, nearbyCarousel(items, summary))
}
