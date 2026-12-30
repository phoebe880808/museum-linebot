// 檢查回覆內容，也檢查 LINE 的格式規定，避免上線後才被 LINE 拒絕
import test from 'node:test'
import assert from 'node:assert/strict'
import { MENU } from '../src/menu.js'
import { CITIES } from '../src/museumApi.js'
import { replyToLocation, replyToText } from '../src/reply.js'
import { sampleMuseums, sampleShows } from './sample.js'

// 依照 LINE Messaging API 的限制檢查一組回覆訊息
const checkLineRules = (messages) => {
  assert.ok(messages.length >= 1 && messages.length <= 5, '一次最多回覆 5 則')
  for (const message of messages) {
    if (message.type === 'text') {
      assert.ok(message.text.length > 0 && message.text.length <= 5000, '文字不能空白')
    }
    if (message.type === 'flex') {
      assert.ok(message.altText.length > 0 && message.altText.length <= 400, 'altText 長度')
      assert.ok(message.contents.contents.length <= 12, '輪播最多 12 張')
      const json = JSON.stringify(message.contents)
      assert.ok(Buffer.byteLength(json) <= 50000, '輪播不能超過 50 KB')
      // 卡片裡每段文字都不能是空字串
      assert.ok(!json.includes('"text":""'), '卡片裡有空白文字')
      // 按下按鈕送出的文字最多 300 字，按鈕名稱最多 20 字
      for (const [, label] of json.matchAll(/"label":"([^"]*)"/g)) assert.ok(label.length <= 20)
      // 按鈕網址只能是 https、http 或 tel
      for (const [, uri] of json.matchAll(/"uri":"([^"]*)"/g)) {
        assert.match(uri, /^(https?:\/\/|tel:)/)
      }
    }
    if (message.quickReply) {
      const { items } = message.quickReply
      assert.ok(items.length >= 1 && items.length <= 13, '快速回覆 1～13 個')
      for (const { action } of items) assert.ok(action.label.length <= 20, action.label)
    }
  }
  // 快速回覆只放在最後一則
  messages.slice(0, -1).forEach((m) => assert.equal(m.quickReply, undefined))
}

const museums = sampleMuseums()
const getShows = async () => sampleShows()
const ask = (text, list = museums) => replyToText(text, list, { getShows })
const locate = (topic, list = museums) => replyToLocation(22.62, 120.28, list, { topic, getShows })
const buttonsOf = (messages) =>
  messages.at(-1).quickReply.items.map(({ action }) => action.text || action.type)

test('說明', async () => {
  const messages = await ask('說明')
  checkLineRules(messages)
  assert.match(messages[0].text, /館你去哪/)
  assert.ok(messages[0].quickReply)
})

test('縣市查詢：台北 → 臺北市的博物館卡片', async () => {
  const messages = await ask('台北')
  checkLineRules(messages)
  assert.match(messages[0].text, /臺北市/)
  assert.equal(messages[1].type, 'flex')
  assert.equal(messages[1].contents.contents.length, 1)
})

test('分類查詢：先問想看哪裡，再回覆卡片', async () => {
  const question = await ask('歷史')
  checkLineRules(question)
  assert.deepEqual(buttonsOf(question), ['location', '全部 歷史與人文', '高雄市 歷史與人文'])
  const messages = await ask('全部 歷史與人文')
  checkLineRules(messages)
  assert.equal(messages[1].contents.contents.length, 2)
})

test('關鍵字查詢', async () => {
  const messages = await ask('鐵道')
  checkLineRules(messages)
  assert.match(JSON.stringify(messages[1]), /哈瑪星台灣鐵道館/)
})

test('熱門與推薦', async () => {
  checkLineRules(await ask('熱門'))
  checkLineRules(await ask('推薦'))
})

test('找不到時給提示和按鈕', async () => {
  const messages = await ask('不存在的東西')
  checkLineRules(messages)
  assert.match(messages[0].text, /找不到/)
})

test('縣市沒有博物館時，說明是資料裡沒有', async () => {
  const messages = await ask('雲林')
  checkLineRules(messages)
  assert.match(messages[0].text, /目前沒有雲林縣/)
})

test('位置查詢：卡片上顯示距離', async () => {
  const messages = await replyToLocation(22.62, 120.28, museums)
  checkLineRules(messages)
  assert.match(JSON.stringify(messages[1]), /公里/)
})

test('沒有官網和電話的館，只顯示交通美食按鈕', async () => {
  const messages = await ask('木育')
  checkLineRules(messages)
  const labels = [...JSON.stringify(messages[1].contents).matchAll(/"label":"([^"]*)"/g)]
  assert.deepEqual(
    labels.map((m) => m[1]),
    ['交通美食'],
  )
})

test('超過 10 間時只顯示 10 張卡片', async () => {
  const many = Array.from({ length: 15 }, (_, i) => ({ ...museums[0], name: `鐵道館${i}` }))
  const messages = await ask('鐵道', many)
  checkLineRules(messages)
  assert.equal(messages[1].contents.contents.length, 10)
  assert.match(messages[0].text, /共 15 間/)
})

test('六格選單送出的文字，機器人都看得懂', async () => {
  for (const text of MENU) {
    const messages = await ask(text)
    checkLineRules(messages)
    assert.doesNotMatch(messages[0].text, /找不到/, text)
  }
})

test('縣市查詢：先選區域，再選有博物館的縣市', async () => {
  assert.deepEqual(buttonsOf(await ask('縣市查詢')), ['北部', '中部', '南部', '東部', '離島'])
  assert.deepEqual(buttonsOf(await ask('南部')), ['高雄市'])
})

test('主題探索：主題和四大分類合起來剛好 13 個按鈕', async () => {
  const buttons = buttonsOf(await ask('主題探索'))
  assert.equal(buttons.length, 13)
})

test('半日順遊：第一張是逛館地圖，中間寫出每站距離，最後是換一組', async () => {
  const messages = await ask('高雄 順遊')
  checkLineRules(messages)
  const json = JSON.stringify(messages[1])
  assert.match(json, /第 1 站/)
  assert.match(json, /離上一站約 \d+\.\d 公里/)
  const cards = messages[1].contents.contents
  const [first, last] = [cards[0], cards.at(-1)]
  assert.match(JSON.stringify(first), /逛館地圖.*打開整段路線/)
  assert.doesNotMatch(JSON.stringify(first), /換一組/)
  assert.deepEqual(last.body.action, { type: 'message', label: '換一組', text: '高雄市 順遊' })
  assert.ok(!buttonsOf(messages).includes('高雄市 順遊')) // 下方不重複放「換一組」
})

// 有一間館票價 30 元，其他都沒有票價
const cheap = museums.map((m, i) => ({ ...m, ticket: i === 1 ? '全票 一般民眾 30元' : m.ticket }))

test('銅板、展覽、主題：都先問附近、全部或縣市', async () => {
  for (const [word, name] of [
    ['銅板看館', '銅板'],
    ['現正展出', '展覽'],
    ['交通產業', '交通產業'],
  ]) {
    const messages = await ask(word, cheap)
    checkLineRules(messages)
    assert.deepEqual(buttonsOf(messages), ['location', `全部 ${name}`, `高雄市 ${name}`])
  }
})

test('選了縣市就只列那個縣市；沒有時列出其他縣市', async () => {
  const messages = await ask('高雄 銅板', cheap)
  checkLineRules(messages)
  assert.equal(messages[1].contents.contents.length, 1)
  assert.deepEqual(buttonsOf(messages), ['location', '銅板看館', '說明'])
  assert.match(JSON.stringify(await ask('高雄 交通產業')), /哈瑪星/)

  const none = await ask('台北 銅板', cheap)
  checkLineRules(none)
  assert.match(none[0].text, /沒有臺北市/)
  assert.ok(buttonsOf(none).includes('高雄市 銅板'))
})

test('縣市超過 11 個時分成兩頁，一個都不漏', async () => {
  const cities = CITIES.slice(0, 20)
  const many = cities.map((city) => ({ ...museums[0], name: `${city}鐵道館`, city }))
  const first = await ask('交通產業', many)
  const second = await ask('更多縣市 交通產業', many)
  checkLineRules(first)
  checkLineRules(second)
  const buttons = [...buttonsOf(first), ...buttonsOf(second)]
  for (const city of cities) assert.ok(buttons.includes(`${city} 交通產業`), city)
})

test('找附近：依照剛才的功能篩選，並顯示距離', async () => {
  for (const [topic, title] of [
    ['銅板', /銅板看館｜你的附近/],
    ['展覽', /今天有展覽的館｜你的附近/],
    ['交通產業', /「交通產業」主題｜你的附近/],
  ]) {
    const messages = await locate(topic, cheap)
    checkLineRules(messages)
    assert.match(messages[0].text, title)
    assert.match(JSON.stringify(messages[1]), /"距離".*約 \d+\.\d 公里/)
  }
  assert.equal((await locate('銅板', cheap))[1].contents.contents.length, 1)
})

test('附近順遊：寫出離你多遠，路線從你的位置出發', async () => {
  const messages = await locate('順遊')
  checkLineRules(messages)
  const json = JSON.stringify(messages[1])
  assert.match(json, /離你約 \d+\.\d 公里/)
  assert.match(json, /dir\/\?api=1&destination=/)
})

test('記住正在看的功能；改看別的就清掉', async () => {
  const topics = []
  const options = { getShows, remember: (topic) => topics.push(topic) }
  const last = async (text) => {
    await replyToText(text, museums, options)
    return topics.at(-1)
  }
  assert.equal(await last('銅板看館'), '銅板')
  assert.equal(await last('高雄 展覽'), '展覽')
  assert.equal(await last('歷史'), '歷史與人文')
  assert.equal(await last('半日順遊'), '順遊')
  assert.equal(await last('附近的博物館'), '')
  assert.equal(await last('台北'), '')
})

test('現正展出：卡片顯示展覽名稱和結束日', async () => {
  const messages = await ask('全部 展覽')
  checkLineRules(messages)
  assert.match(JSON.stringify(messages[1]), /鐵道特展（到 \d{4}\/01\/31）/)
  assert.match(messages[0].text, /以官網為準/)
})

test('查不到展覽時不會出錯', async () => {
  const options = { getShows: async () => [], topic: '展覽' }
  for (const messages of [
    await replyToText('現正展出', museums, options),
    await replyToText('高雄 展覽', museums, options),
    await replyToLocation(22.62, 120.28, museums, options),
  ]) {
    checkLineRules(messages)
    assert.match(messages[0].text, /查無/)
  }
})

test('交通美食：回覆那一間館的小卡', async () => {
  const messages = await ask('交通美食 見城館')
  checkLineRules(messages)
  assert.match(JSON.stringify(messages[0]), /附近美食/)
})
