// 博物館資料：用 axios 向文化部開放資料平台發送 HTTP 請求取得，並整理成好用的格式
// 資料集：https://data.gov.tw/dataset/6242
import axios from 'axios'

export const DATA_URL =
  'https://cloud.culture.tw/frontsite/trans/emapOpenDataAction.do?method=exportEmapJson&typeId=H'

// 抓到的資料在記憶體保留 1 小時，期間內的查詢不用重新下載，回覆比較快
const CACHE_MS = 60 * 60 * 1000

// 全台 22 個縣市（資料使用「臺」字）
export const CITIES = [
  '臺北市',
  '新北市',
  '基隆市',
  '桃園市',
  '新竹市',
  '新竹縣',
  '苗栗縣',
  '臺中市',
  '彰化縣',
  '南投縣',
  '雲林縣',
  '嘉義市',
  '嘉義縣',
  '臺南市',
  '高雄市',
  '屏東縣',
  '宜蘭縣',
  '花蓮縣',
  '臺東縣',
  '澎湖縣',
  '金門縣',
  '連江縣',
]

let cache = { museums: [], time: 0 }

// 去掉前後空白，連續空白（含全形空白、Tab）縮成一個
const clean = (value) => (typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : '')

// 全形數字和連字號轉成半形，例如「０２－２７」→「02-27」
const toHalfWidth = (text) => text.replace(/[０-９－]/g, (char) => char.normalize('NFKC'))

// 資料裡有 2 筆沒填縣市，從地址找出縣市
export const findCityInAddress = (address) =>
  CITIES.find((city) => address.replaceAll('台', '臺').includes(city)) || ''

// 只接受 http / https 開頭的網址，並把中文等字元轉成 LINE 接受的格式
export const toUrl = (value) => {
  const text = clean(value)
  if (!/^https?:\/\//i.test(text)) return ''
  try {
    return new URL(text).href
  } catch {
    return ''
  }
}

// 把「(07)521-8900」這類電話轉成撥號用的「tel:075218900」
// 只取第一支電話，並去掉分機（例如「02-23945185分機857」「07-6262620-2806」）
export const toTel = (value) => {
  const first = clean(value)
    .normalize('NFKC') // 全形數字「０２」轉成半形「02」
    .replace(/^\+?886[\s-]*/, '0')
    .split(/[、,，/;；#*~轉或]|分機|ext/i)[0]
  let digits = ''
  for (const part of first.split('-')) {
    digits += part.replace(/[^\d]/g, '')
    if (digits.length >= 9) break // 台灣電話是 9～10 碼，後面多出來的是分機
  }
  return digits.length >= 8 && digits.length <= 10 ? `tel:${digits}` : ''
}

const toNumber = (value) => {
  const number = parseFloat(value)
  return Number.isFinite(number) && number !== 0 ? number : null
}

// 把一筆原始資料整理成機器人要用的欄位
export const normalizeMuseum = (raw) => {
  const address = toHalfWidth(clean(raw.address))
  return {
    name: clean(raw.name),
    nameEng: clean(raw.name_eng),
    type: clean(raw.type) || '綜合與其他',
    city: clean(raw.cityName).replaceAll('台', '臺') || findCityInAddress(address),
    address,
    phone: toHalfWidth(clean(raw.phone)),
    tel: toTel(raw.phone),
    website: toUrl(raw.website) || toUrl(raw.facebook),
    ticket: clean(raw.ticketPrice),
    lat: toNumber(raw.latitude),
    lng: toNumber(raw.longitude),
    hits: Number(raw.hitRate) || 0,
  }
}

// 取得所有博物館：先看快取，過期才用 axios 重新抓
export const getMuseums = async () => {
  if (cache.museums.length && Date.now() - cache.time < CACHE_MS) {
    return cache.museums
  }
  try {
    const { data } = await axios.get(DATA_URL, { timeout: 10000 })
    const list = typeof data === 'string' ? JSON.parse(data.replace(/^\uFEFF/, '')) : data
    if (!Array.isArray(list)) throw new Error('資料格式不是陣列')
    cache = { museums: list.map(normalizeMuseum).filter((m) => m.name), time: Date.now() }
  } catch (error) {
    // 抓不到新資料時，如果有舊資料就先用舊的；完全沒有資料才回報錯誤
    if (!cache.museums.length) throw error
    console.error('更新博物館資料失敗，先使用上一次的資料：', error.message)
  }
  return cache.museums
}
