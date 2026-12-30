import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import {
  againBubble,
  colorOf,
  directionsUrl,
  iconOf,
  kmText,
  museumBubble,
  nearbyUrl,
  tourBubble,
  travelBubble,
} from '../src/cards.js'
import { CITIES } from '../src/museumApi.js'
import { sampleMuseums } from './sample.js'

const [hamasen, seen, , woodRoom] = sampleMuseums()

test('22 個縣市的顏色都不一樣；沒有縣市時用預設顏色', () => {
  const sides = [...CITIES, ''].map((city) => colorOf(city).side)
  assert.equal(new Set(sides).size, 23)
})

test('同一個縣市、不同分類：顏色一樣，小圖示不同', () => {
  const [a, b] = ['歷史與人文', '自然與科學'].map((type) => museumBubble({ ...hamasen, type }))
  const colors = (bubble) => JSON.stringify(bubble).match(/#[0-9A-F]{6}/g)
  assert.deepEqual(colors(a), colors(b))
  assert.match(JSON.stringify(a), /history\.png/)
  assert.match(JSON.stringify(b), /nature\.png/)
})

test('四種分類的圖示都不一樣；沒看過的分類用星星', () => {
  const icons = ['歷史與人文', '藝術與工藝', '自然與科學', '綜合與其他'].map(iconOf)
  assert.equal(new Set(icons).size, 4)
  assert.equal(iconOf('新的分類'), 'mix')
})

test('城市印章顯示縣市的前兩個字', () => {
  const [side] = museumBubble(hamasen).body.contents
  const words = side.contents[0].contents.map((item) => item.text)
  assert.deepEqual(words, ['高', '雄'])
})

test('可以在最上面加一列，也可以整組換掉', () => {
  const top = JSON.stringify(museumBubble(hamasen, { top: [['距離', '約 1.2 公里']] }))
  assert.match(top, /約 1\.2 公里.*蓬萊路/)
  const rows = JSON.stringify(museumBubble(hamasen, { rows: [['特展', '鐵道特展']] }))
  assert.match(rows, /鐵道特展/)
  assert.doesNotMatch(rows, /蓬萊路/)
})

test('交通美食小卡：四顆按鈕都打開 Google 地圖', () => {
  const buttons = travelBubble(hamasen).body.contents[1].contents[2].contents
  assert.deepEqual(
    buttons.map(({ action }) => action.label),
    ['自駕', '大眾運輸', '停車場', '附近美食'],
  )
  for (const { action } of buttons) assert.match(action.uri, /^https:\/\/www\.google\.com\/maps\//)
})

test('路線網址：有座標用座標，沒有就用名稱加地址', () => {
  assert.match(
    directionsUrl(hamasen, 'transit'),
    /destination=22\.620758%2C120\.278379&travelmode=transit$/,
  )
  assert.ok(
    directionsUrl(woodRoom, 'driving').includes(encodeURIComponent('木育教室 新竹縣竹東鎮')),
  )
})

test('找附近時，館名後面的補充說明不放進網址', () => {
  const url = nearbyUrl({ name: '史前館(康樂本館)', city: '臺東縣' }, '美食')
  assert.ok(url.endsWith(encodeURIComponent('美食 史前館 臺東縣')))
})

test('按鈕之間才有直的撕線', () => {
  const count = (museum) => JSON.stringify(museumBubble(museum)).split('tear-side.png').length - 1
  assert.equal(count(hamasen), 2)
  assert.equal(count(woodRoom), 0)
})

test('卡片用到的圖片，icons 資料夾裡都有', () => {
  const stops = [hamasen, seen, woodRoom].map((museum) => ({ museum, km: 1 }))
  const others = JSON.stringify([
    travelBubble(hamasen),
    againBubble('高雄市'),
    tourBubble(stops, '高雄市'),
    tourBubble(stops.slice(0, 2), '高雄市'),
  ])
  for (const type of ['歷史與人文', '藝術與工藝', '自然與科學', '綜合與其他']) {
    const json = JSON.stringify(museumBubble({ ...hamasen, type }))
    for (const [, name] of (json + others).matchAll(/\/icons\/([^"]+)"/g)) {
      assert.ok(existsSync(new URL(`../icons/${name}`, import.meta.url)), name)
    }
  }
})

test('逛館地圖：依照站數換插圖，寫出每段距離，不用城市印章', () => {
  const stops = [hamasen, seen, woodRoom].map((museum, i) => ({ museum, km: i && i + 0.2 }))
  const json = JSON.stringify(tourBubble(stops, '高雄市'))
  assert.match(json, /route-3\.png.*約 1\.2 公里.*約 2\.2 公里/)
  assert.match(JSON.stringify(tourBubble(stops.slice(0, 2), '高雄市')), /route-2\.png/)
  assert.doesNotMatch(json, /tear/)
  assert.equal(kmText(0.03), '不到 0.1 公里')
})
