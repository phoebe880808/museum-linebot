import test from 'node:test'
import assert from 'node:assert/strict'
import {
  THEMES,
  cheapMuseums,
  distanceKm,
  findCategory,
  findCities,
  nearest,
  planTour,
  planTourNear,
  popular,
  randomPick,
  searchByKeyword,
  searchByTheme,
} from '../src/search.js'
import { sampleMuseums } from './sample.js'

test('分類：簡稱和全名都認得', () => {
  assert.equal(findCategory('歷史'), '歷史與人文')
  assert.equal(findCategory('藝術與工藝'), '藝術與工藝')
  assert.equal(findCategory('鐵道'), '')
})

test('縣市：台／臺都可以，有沒有「市」「縣」都可以', () => {
  assert.deepEqual(findCities('台北'), ['臺北市'])
  assert.deepEqual(findCities('高雄市'), ['高雄市'])
  assert.deepEqual(findCities('新竹'), ['新竹市', '新竹縣'])
  assert.deepEqual(findCities('新竹縣'), ['新竹縣'])
  assert.deepEqual(findCities('北'), [])
  assert.deepEqual(findCities('鐵道'), [])
})

test('關鍵字：名稱裡的「台」「臺」視為相同', () => {
  const names = searchByKeyword(sampleMuseums(), '臺灣鐵道').map((m) => m.name)
  assert.deepEqual(names, ['哈瑪星台灣鐵道館'])
})

test('關鍵字：可以搜英文名稱和地址', () => {
  assert.equal(searchByKeyword(sampleMuseums(), 'railway').length, 1)
  assert.equal(searchByKeyword(sampleMuseums(), '左營')[0].name, '見城館')
})

test('熱門：依點閱數由高到低', () => {
  const names = popular(sampleMuseums(), 2).map((m) => m.name)
  assert.deepEqual(names, ['國立中正紀念堂管理處', '哈瑪星台灣鐵道館'])
})

test('隨機推薦：會從清單中挑一間', () => {
  const museums = sampleMuseums()
  assert.equal(randomPick(museums, () => 0).name, museums[0].name)
  assert.equal(randomPick(museums, () => 0.99).name, museums[3].name)
})

test('距離：高雄到臺北大約 300 公里', () => {
  const km = distanceKm(22.62, 120.28, 25.03, 121.52)
  assert.ok(km > 280 && km < 320, `算出 ${km}`)
})

test('附近：由近到遠，沒有座標的略過', () => {
  // 位置在駁二附近
  const result = nearest(sampleMuseums(), 22.62, 120.28)
  assert.equal(result.length, 3)
  assert.equal(result[0].museum.name, '哈瑪星台灣鐵道館')
  assert.ok(result[0].km < result[1].km)
})

test('主題：國立科學工藝博物館屬於天文科學，不是工藝陶瓷', () => {
  const museums = [{ name: '國立科學工藝博物館', hits: 1 }]
  const themes = Object.keys(THEMES).filter((theme) => searchByTheme(museums, theme).length)
  assert.deepEqual(themes, ['天文科學'])
})

test('銅板看館：100 元以下或免費，由便宜到貴；沒有票價的不列', () => {
  const tickets = ['全票 一般 100元', '', '免費 大眾 免費', '全票 一般 150元', '優待票 學生 50元']
  const museums = tickets.map((ticket) => ({ name: ticket, ticket, hits: 1 }))
  assert.deepEqual(
    cheapMuseums(museums).map((m) => m.ticket),
    ['免費 大眾 免費', '全票 一般 100元'],
  )
})

// 緯度差 0.01 大約是 1.1 公里
const at = (name, lat, city = '甲市') => ({ name, city, lat, lng: 121, hits: 1 })

test('順遊：每次去最近的下一間，同一個地點不排兩次', () => {
  const museums = [at('一', 25), at('一的隔壁棟', 25), at('二', 25.01), at('三', 25.03)]
  const stops = planTour(museums, ['甲市'], () => 0)
  assert.equal(stops.length, 3)
  assert.equal(stops[0].km, 0)
  for (const { km } of stops.slice(1)) assert.ok(km > 0.05 && km < 4)
})

test('順遊：超過 15 公里的館不排，也可以跨到隔壁縣市', () => {
  const museums = [at('一', 25), at('隔壁縣市', 25.05, '乙市'), at('很遠', 26, '乙市')]
  assert.deepEqual(
    planTour(museums, ['甲市']).map(({ museum }) => museum.name),
    ['一', '隔壁縣市'],
  )
  assert.deepEqual(planTour(museums, ['丙市']), [])
})

test('附近順遊：離使用者 15 公里內才排', () => {
  const museums = [at('一', 25), at('二', 25.01), at('三', 25.02)]
  const { stops, km } = planTourNear(museums, 24.99, 121)
  assert.deepEqual(
    stops.map(({ museum }) => museum.name),
    ['一', '二', '三'],
  )
  assert.ok(km > 1 && km < 1.2)
  assert.deepEqual(planTourNear(museums, 24, 121).stops, [])
})
