// 現正展出：用 axios 向四個公開資料來源發送 HTTP 請求，整理成同一種格式再合併
import axios from 'axios'
import { sameTai } from './search.js'

const CACHE_MS = 60 * 60 * 1000 // 抓到的資料保留 1 小時
const RETRY_MS = 5 * 60 * 1000 // 連不上的來源，5 分鐘後再試

// 各種日期寫法都轉成「2026/12/24」；民國年「115-12-24」也可以。看不懂就回傳空字串
export const toDate = (value) => {
  const match = String(value ?? '')
    .trim()
    .match(/^(\d{2,4})[-/](\d{2})[-/](\d{2})/)
  if (!match) return ''
  const year = Number(match[1])
  return `${year < 1000 ? year + 1911 : year}/${match[2]}/${match[3]}`
}

const clean = (text) =>
  String(text ?? '')
    .replace(/\s+/g, ' ')
    .trim()

// 故宮的地點以「北部院區」「南部院區」開頭，國外展覽不屬於這兩個館
const palaceMuseum = (location) => {
  if (location.startsWith('南部院區')) return '國立故宮博物院南部院區'
  if (/^(北部院區|張大千)/.test(location)) return '國立故宮博物院'
  return ''
}

// 每個來源：網址，以及怎麼把資料整理成 { title, start, end, museum 或 place }
// end 是空字串代表長期展出；unsure 代表結束日期不可靠
export const SOURCES = [
  {
    name: '文化部',
    url: 'https://cloud.culture.tw/frontsite/trans/SearchShowAction.do?method=doFindTypeJ&category=6',
    read: (data) =>
      data.map((show) => {
        const end = toDate(show.endDate)
        return {
          title: clean(show.title),
          start: toDate(show.startDate),
          end,
          place: clean(show.showInfo?.[0]?.locationName),
          unsure: end.endsWith('/12/31'), // 很多館統一登錄到年底，不是真正的結束日
          valid: Boolean(end),
        }
      }),
  },
  {
    name: '故宮',
    url: 'https://odapi.npm.gov.tw/data/open/api/v1/exhibition/current.json',
    read: (data) =>
      data
        .filter((show) => clean(show.title) !== '導覽大廳')
        .map((show) => {
          const [start, end] = String(show.time).split('~').map(clean)
          return {
            title: clean(show.title),
            start: toDate(start),
            end: toDate(end),
            museum: palaceMuseum(clean(show.location)),
            valid: !end || Boolean(toDate(end)),
          }
        }),
  },
  {
    name: '科博館',
    // 這裡的 key 是公開資料網址的一部分，不是機器人的金鑰
    url: 'https://www.nmns.edu.tw/backend/opendata/Exhibition/list?key=571fe588-7dae-4cab-8805-8143f910d88a',
    read: (data) =>
      data.itemList.map((show) => ({
        title: clean(show.title),
        start: toDate(show.dateStart),
        end: toDate(show.dateEnd),
        museum: '國立自然科學博物館',
        valid: Boolean(toDate(show.dateEnd)),
      })),
  },
  {
    name: '科工館',
    url: 'https://www.nstm.gov.tw/OpenDataRoute/8d2ebef5-cf0e-44b7-ae63-513ba3805865?format=json',
    read: (data) =>
      data
        .filter((show) => show.Category === '特展')
        .map((show) => ({
          title: clean(show.ExhibitionName),
          start: toDate(show.ExhibitionStartTime),
          end: toDate(show.ExhibitionEndTime),
          museum: '國立科學工藝博物館',
          valid: Boolean(toDate(show.ExhibitionEndTime)),
        })),
  },
]

// 整理一個來源的資料，丟掉沒有名稱、日期看不懂的
export const readSource = (source, data) => {
  const json = typeof data === 'string' ? JSON.parse(data.replace(/^\uFEFF/, '')) : data
  return source.read(json).filter((show) => show.title && show.start && show.valid)
}

const cache = {} // { 來源名稱: { shows, nextTime } }

const loadSource = async (source) => {
  const saved = cache[source.name]
  if (saved && Date.now() < saved.nextTime) return saved.shows
  try {
    const { data } = await axios.get(source.url, { timeout: 8000 })
    cache[source.name] = { shows: readSource(source, data), nextTime: Date.now() + CACHE_MS }
  } catch (error) {
    // 一個來源連不上，不影響其他來源；有舊資料就先用舊的
    console.error(`抓不到${source.name}的展覽資料：`, error.message)
    cache[source.name] = { shows: saved?.shows || [], nextTime: Date.now() + RETRY_MS }
  }
  return cache[source.name].shows
}

export const getShows = async () => (await Promise.all(SOURCES.map(loadSource))).flat()

// ---- 展覽和博物館配對 ----

const plain = (text) => sameTai(text).replace(/[\s「」・．.,，-]/g, '')
const withoutNote = (text) => text.replace(/[（(/].*$/, '')

// 場地名稱 → 博物館。有好幾間符合時選寫在最後面的，因為通常寫成「總館-分館」
export const findMuseumByPlace = (place, museums) => {
  for (const text of [withoutNote(place), place].map(plain)) {
    const found = museums
      .map((museum) => {
        const name = plain(withoutNote(museum.name))
        const index = text.lastIndexOf(name)
        return { museum, length: name.length, end: index < 0 ? -1 : index + name.length }
      })
      .filter(({ end }) => end >= 0)
      .sort((a, b) => b.end - a.end || b.length - a.length)
    if (found.length) return found[0].museum
  }
  return undefined
}

// 今天的日期（臺灣時間），格式「2026/12/24」
export const todayInTaiwan = (now = new Date()) =>
  now.toLocaleDateString('sv-SE', { timeZone: 'Asia/Taipei' }).replaceAll('-', '/')

// 特展：展期明確；常設：名稱有寫、沒有結束日，或展期三年以上；
// 展覽：文化部資料只登錄到年底，看不出是特展還是常設
const KINDS = ['特展', '展覽', '常設']
export const showKind = ({ title, start, end, unsure }) => {
  if (/特展/.test(title)) return '特展'
  if (/常設|精華展/.test(title) || !end) return '常設'
  if (Number(end.slice(0, 4)) - Number(start.slice(0, 4)) >= 3) return '常設'
  return unsure ? '展覽' : '特展'
}
const rank = (show) => KINDS.indexOf(showKind(show))

// 今天有展覽的館：[{ museum, shows }]，有特展的館排前面，每間館也是特展排前面
export const museumsOnShow = (museums, shows, today = todayInTaiwan()) => {
  // 線上展不用到館看，不列
  const current = shows.filter(
    ({ title, start, end }) => start <= today && (!end || end >= today) && !/線上/.test(title),
  )
  // 故宮、科博館、科工館有自己的資料，就不用文化部那一份
  const ownNames = new Set(current.map((show) => show.museum).filter(Boolean))

  const groups = new Map()
  for (const show of current) {
    const museum = show.place
      ? findMuseumByPlace(show.place, museums)
      : museums.find(({ name }) => name === show.museum)
    if (!museum || (show.place && ownNames.has(museum.name))) continue
    const list = groups.get(museum) || []
    if (!list.some(({ title }) => title === show.title)) list.push(show)
    groups.set(museum, list)
  }

  return [...groups]
    .map(([museum, list]) => ({
      museum,
      // 同一類裡，快結束的排前面
      shows: list.sort((a, b) => rank(a) - rank(b) || (a.end || '9').localeCompare(b.end || '9')),
    }))
    .sort((a, b) => rank(a.shows[0]) - rank(b.shows[0]) || b.museum.hits - a.museum.hits)
}
