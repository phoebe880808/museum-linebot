// 把很長的門票說明整理成一句話，例如「一般 350 元，部分對象免費」
// 原始資料的寫法是「票種 對象 價格」重複好幾組：
// 「全票 一般觀眾 50元 優待票 學生 25元 免費 未滿6歲兒童 免費」

// 拆成一組一組的 { words: 票種和對象, price: 價格 }，免費的價格是 0
const splitTickets = (ticket) =>
  [...ticket.matchAll(/(.*?)\s*(?:([\d,]+)元|免費)(?=\s|$)/g)].map(([, words, price]) => ({
    words: words.trim(),
    price: price ? Number(price.replaceAll(',', '')) : 0,
  }))

const FULL_PRICE = /全 ?票?$|^成人$|^一般票/
const NORMAL_PEOPLE = /一般|大眾|遊客|歲以上單人票/
const DISCOUNT = /團體|學生|優待|優惠|折|半票|兒童票|年卡|卡友|聯合|縣民|市民|長者/

// 拿掉括號裡的補充說明，括號裡還有括號也一起拿掉
const removeNotes = (text) => {
  const next = text.replace(/[（(][^（()）]*[）)]/g, '')
  return next === text ? text : removeNotes(next)
}

// 是不是一般民眾要付的票價（不是學生票、團體票這類優惠）
const isNormalPrice = ({ words, price }) => {
  if (!price) return false
  const text = removeNotes(words)
  const kind = text.split(' ')[0]
  if (text.includes('團體')) return false
  if (FULL_PRICE.test(kind) || /一般(觀眾|民眾)/.test(text)) return true
  return NORMAL_PEOPLE.test(text) && !DISCOUNT.test(text)
}

const priceRange = (prices) => {
  const min = Math.min(...prices)
  const max = Math.max(...prices)
  return min === max ? `${min} 元` : `${min}～${max} 元`
}

// 全部免費時，如果原文有寫範圍或條件（例如「僅預約導覽開放入場」）就保留
const freeLabel = (ticket) => {
  const parts = ticket.split(' ').filter((part) => part !== '免費')
  const unique = parts.filter(
    (part, i) => !parts.some((other, j) => j !== i && other.includes(part)),
  )
  const label = unique.join('，')
  return label.includes('免費') && label.length <= 20 ? label : '免費參觀'
}

export const shortTicket = (ticket) => {
  if (!ticket) return ''
  const tickets = splitTickets(ticket)
  if (!tickets.length) return '請洽館方'

  const paid = tickets.filter(({ price }) => price > 0)
  if (!paid.length) return freeLabel(ticket)

  const normal = paid.filter(isNormalPrice)
  const range = priceRange((normal.length ? normal : paid).map(({ price }) => price))
  const label = normal.length ? `一般 ${range}` : range
  return paid.length < tickets.length ? `${label}，部分對象免費` : label
}

// 一般民眾最多要付多少錢：免費是 0，看不出來是 null（用在「銅板看館」）
export const adultPrice = (ticket) => {
  if (!ticket) return null
  const tickets = splitTickets(ticket)
  if (!tickets.length) return null
  if (tickets.every(({ price }) => price === 0)) return 0
  const normal = tickets.filter(isNormalPrice)
  return normal.length ? Math.max(...normal.map(({ price }) => price)) : null
}
