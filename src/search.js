// 搜尋功能：全部都是「給資料、回結果」的函式，不連網，方便測試
import { CITIES } from './museumApi.js'
import { adultPrice } from './ticket.js'

// 使用者輸入的詞 → 資料裡的分類名稱
const CATEGORY_WORDS = {
  歷史: '歷史與人文',
  人文: '歷史與人文',
  藝術: '藝術與工藝',
  工藝: '藝術與工藝',
  美術: '藝術與工藝',
  自然: '自然與科學',
  科學: '自然與科學',
  綜合: '綜合與其他',
}

// 「主題探索」的主題 → 館名裡要有的字。想增加主題，在這裡加一行就好
export const THEMES = {
  美術館: /美術館/,
  工藝陶瓷: /(?<!科學)工藝|陶瓷|木雕|木藝|木生活|木家具|木育|藝師館/,
  名人文學: /文學|故居|古宅|國父|中正|林獻堂|鳳飛飛/,
  族群文化: /客家|原住民|眷村|泰雅|民族學|人類學/,
  考古古蹟: /考古|史前|遺址|化石|古生物|古蹟|十三行|紅毛城/,
  動物植物: /動物|植物|昆蟲|鳥園|(?<!古)生物|海洋/,
  天文科學: /天文|科學|工學|物理|地震|防災/,
  交通產業: /鐵道|驛|海事|郵政|黃金|水道|勞工/,
  戲曲電影: /皮影|偶戲|戲劇|戲曲|電影|影像|傳統藝術/,
}

// 「縣市查詢」先選區域，再選縣市
export const REGIONS = {
  北部: ['臺北市', '新北市', '基隆市', '桃園市', '新竹市', '新竹縣'],
  中部: ['苗栗縣', '臺中市', '彰化縣', '南投縣', '雲林縣'],
  南部: ['嘉義市', '嘉義縣', '臺南市', '高雄市', '屏東縣'],
  東部: ['宜蘭縣', '花蓮縣', '臺東縣'],
  離島: ['澎湖縣', '金門縣', '連江縣'],
}

// 「台」「臺」都當成同一個字
export const sameTai = (text) => text.replaceAll('台', '臺')

// 熱門程度由高到低排序（不改動原本的陣列）
const byHits = (list) => [...list].sort((a, b) => b.hits - a.hits)

// 輸入是不是分類？是的話回傳分類名稱，例如「藝術」→「藝術與工藝」
export const findCategory = (text) => {
  const words = Object.values(CATEGORY_WORDS)
  if (words.includes(text)) return text
  return CATEGORY_WORDS[text] || ''
}

// 輸入是不是縣市？「台北」「臺北市」都算；「新竹」會同時找到新竹市與新竹縣
export const findCities = (text) => {
  if (CITIES.includes(sameTai(text))) return [sameTai(text)] // 寫完整的「新竹縣」就只找新竹縣
  const word = sameTai(text).replace(/[市縣]$/, '')
  if (word.length < 2) return []
  return CITIES.filter((city) => city.slice(0, -1) === word)
}

export const searchByCategory = (museums, category) =>
  byHits(museums.filter((m) => m.type === category))

export const searchByCities = (museums, cities) =>
  byHits(museums.filter((m) => cities.includes(m.city)))

// 關鍵字可以比對中文名稱、英文名稱或地址（例如「左營」「鐵道」「railway」）
export const searchByKeyword = (museums, keyword) => {
  const word = sameTai(keyword).toLowerCase()
  return byHits(
    museums.filter(
      (m) =>
        sameTai(m.name).includes(word) ||
        m.nameEng.toLowerCase().includes(word) ||
        sameTai(m.address).includes(word),
    ),
  )
}

export const popular = (museums, count = 10) => byHits(museums).slice(0, count)

// random 參數讓測試可以指定「隨機」的結果
export const randomPick = (museums, random = Math.random) =>
  museums[Math.floor(random() * museums.length)]

// 兩個經緯度之間的直線距離（公里），使用 Haversine 公式
export const distanceKm = (lat1, lng1, lat2, lng2) => {
  const toRad = (deg) => (deg * Math.PI) / 180
  const dLat = toRad(lat2 - lat1)
  const dLng = toRad(lng2 - lng1)
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

// 離指定位置最近的幾間博物館（沒有座標的會略過）
export const nearest = (museums, lat, lng, count = 5) =>
  museums
    .filter((m) => m.lat !== null && m.lng !== null)
    .map((m) => ({ museum: m, km: distanceKm(lat, lng, m.lat, m.lng) }))
    .sort((a, b) => a.km - b.km)
    .slice(0, count)

export const searchByTheme = (museums, theme) =>
  byHits(museums.filter((m) => THEMES[theme].test(sameTai(m.name))))

// 每個縣市各有幾間，由多到少：[['臺北市', 41], ['高雄市', 16], …]
export const countByCity = (museums) => {
  const counts = {}
  for (const { city } of museums) if (city) counts[city] = (counts[city] || 0) + 1
  return Object.entries(counts).sort((a, b) => b[1] - a[1])
}

// 銅板看館：一般票 100 元以下或免費，便宜的排前面
export const cheapMuseums = (museums, max = 100) =>
  byHits(museums)
    .map((museum) => ({ museum, price: adultPrice(museum.ticket) }))
    .filter(({ price }) => price !== null && price <= max)
    .sort((a, b) => a.price - b.price)
    .map(({ museum }) => museum)

// ---- 半日順遊 ----

const TOUR_STOPS = 3
const TOUR_LEG_KM = 15 // 離上一站超過 15 公里就不排，才不會隔著海或跨好幾個縣市
const TOUR_MAX_KM = 8 // 全程 8 公里以內算「順路」
const SAME_PLACE_KM = 0.05 // 相距不到 50 公尺當成同一個地方，不排成兩站

// 從 start 出發，每次都去最近、還沒去過的館
const routeFrom = (start, museums) => {
  const stops = [{ museum: start, km: 0 }]
  while (stops.length < TOUR_STOPS) {
    const { lat, lng } = stops.at(-1).museum
    const next = nearest(museums, lat, lng, museums.length).find(({ museum }) =>
      stops.every(
        (stop) =>
          distanceKm(stop.museum.lat, stop.museum.lng, museum.lat, museum.lng) > SAME_PLACE_KM,
      ),
    )
    if (!next || next.km > TOUR_LEG_KM) break
    stops.push(next)
  }
  return stops
}

const totalKm = (stops) => stops.reduce((sum, { km }) => sum + km, 0)
const totalHits = (stops) => stops.reduce((sum, { museum }) => sum + museum.hits, 0)

// 排順遊路線：回傳 [{ museum, km }]，km 是離上一站的直線距離，第一站是 0
// 縣市裡不到三間時，也會找隔壁縣市的館；附近真的沒有館時，可能只有一、兩站
export const planTour = (museums, cities, random = Math.random) => {
  const all = museums.filter((m) => m.lat !== null && m.lng !== null)
  const inCity = all.filter((m) => cities.includes(m.city))
  if (!inCity.length) return []

  const area = inCity.length >= TOUR_STOPS ? inCity : all
  const routes = inCity
    .map((start) => routeFrom(start, area))
    .sort((a, b) => b.length - a.length || totalKm(a) - totalKm(b))
  const close = routes.filter(
    (stops) => stops.length === TOUR_STOPS && totalKm(stops) <= TOUR_MAX_KM,
  )
  if (!close.length) return routes[0]

  // 順路的路線裡，從比較熱門的 8 條隨機選一條，每次按都有機會不一樣
  const best = close.sort((a, b) => totalHits(b) - totalHits(a)).slice(0, 8)
  return best[Math.floor(random() * best.length)]
}

// 從使用者的位置排順遊：在 15 公里內最近的 5 間裡，挑站數最多、路程最短的當起點
// 回傳 { stops, km }，km 是使用者離第一站多遠
export const planTourNear = (museums, lat, lng) =>
  nearest(museums, lat, lng, 5)
    .filter(({ km }) => km <= TOUR_LEG_KM)
    .map(({ museum, km }) => ({ stops: routeFrom(museum, museums), km }))
    .sort(
      (a, b) =>
        b.stops.length - a.stops.length || a.km + totalKm(a.stops) - (b.km + totalKm(b.stops)),
    )[0] || { stops: [], km: 0 }

// 排得出三站的縣市，館多的排前面
export const tourCities = (museums) =>
  countByCity(museums)
    .map(([city]) => city)
    .filter((city) => planTour(museums, [city]).length === TOUR_STOPS)
