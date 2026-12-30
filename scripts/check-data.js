// 檢查能不能用 axios 抓到博物館和展覽資料：npm run check
import axios from 'axios'
import { DATA_URL, getMuseums } from '../src/museumApi.js'
import { SOURCES, museumsOnShow, readSource } from '../src/exhibitions.js'

let museums = []
try {
  museums = await getMuseums()
  const withCoords = museums.filter((m) => m.lat !== null).length
  console.log(`✅ 成功抓到 ${museums.length} 間博物館（${withCoords} 間有座標）`)
  console.log(`   第一筆：${museums[0].name}／${museums[0].city}`)
} catch (error) {
  console.error('❌ 抓不到博物館資料：', error.message)
  console.error(`   請用瀏覽器打開這個網址，確認網站是否正常：\n   ${DATA_URL}`)
  process.exitCode = 1
}

const shows = []
for (const source of SOURCES) {
  try {
    const { data } = await axios.get(source.url, { timeout: 15000 })
    const list = readSource(source, data)
    shows.push(...list)
    console.log(`✅ ${source.name}展覽：${list.length} 筆`)
  } catch (error) {
    console.error(`⚠️ 抓不到${source.name}的展覽資料：${error.message}（其他來源不受影響）`)
  }
}
console.log(`🖼️ 今天有展覽的館：${museumsOnShow(museums, shows).length} 間`)
