import test from 'node:test'
import assert from 'node:assert/strict'
import {
  SOURCES,
  findMuseumByPlace,
  museumsOnShow,
  readSource,
  showKind,
  toDate,
  todayInTaiwan,
} from '../src/exhibitions.js'

const read = (name, data) =>
  readSource(
    SOURCES.find((source) => source.name === name),
    data,
  )
const museum = (name, hits = 0) => ({ name, hits })

test('日期：西元、民國、有時間的都轉成同一種格式', () => {
  assert.equal(toDate('2026/12/24'), '2026/12/24')
  assert.equal(toDate('2026-07-10'), '2026/07/10')
  assert.equal(toDate('115-12-12'), '2026/12/12')
  assert.equal(toDate('0*-12-31'), '')
  assert.equal(toDate(null), '')
})

test('今天的日期用臺灣時間', () => {
  assert.equal(todayInTaiwan(new Date('2026-12-31T17:00:00Z')), '2027/01/01')
})

test('四個來源的原始格式都看得懂，壞資料會略過', () => {
  const culture = read('文化部', [
    {
      title: ' 甲展 ',
      startDate: '2026/01/01',
      endDate: '2026/12/31',
      showInfo: [{ locationName: '見城館' }],
    },
    { title: '沒有日期', startDate: '', endDate: '', showInfo: [] },
  ])
  assert.equal(culture.length, 1)
  assert.equal(culture[0].title, '甲展')
  assert.equal(culture[0].unsure, true)

  const palace = read('故宮', [
    { title: '玉器', time: '2010-12-01 ~ 2030-01-01', location: '北部院區　第一展覽館' },
    { title: '長期展', time: '2020-05-01 ~           ', location: '南部院區' },
    { title: '國外展', time: '2025-09-12 ~ 2025-12-31', location: '捷克國家博物館' },
  ])
  assert.deepEqual(
    palace.map((show) => [show.museum, show.end]),
    [
      ['國立故宮博物院', '2030/01/01'],
      ['國立故宮博物院南部院區', ''],
      ['', '2025/12/31'],
    ],
  )

  const nature = read('科博館', {
    itemList: [{ title: '花展', dateStart: '2026/12/03', dateEnd: '2027/01/03' }],
  })
  assert.equal(nature[0].museum, '國立自然科學博物館')

  const tech = read('科工館', [
    {
      Category: '特展',
      ExhibitionName: '動物展',
      ExhibitionStartTime: '115-12-12',
      ExhibitionEndTime: '116-03-07',
    },
    {
      Category: '體驗設施',
      ExhibitionName: '體驗屋',
      ExhibitionStartTime: '114-06-15',
      ExhibitionEndTime: '0*-12-31',
    },
  ])
  assert.deepEqual(
    tech.map((show) => show.end),
    ['2027/03/07'],
  )
})

test('場地名稱配對：分館優先，括號裡的補充說明不影響', () => {
  const museums = [
    '大溪木藝生態博物館',
    '工藝基地',
    '大溪歷史館(原四連棟)',
    '臺灣客家文化館',
    '客家文化發展中心',
  ].map((name) => museum(name))
  const find = (place) => findMuseumByPlace(place, museums)?.name
  assert.equal(find('桃園市立大溪木藝生態博物館-工藝基地'), '工藝基地')
  assert.equal(find('大溪木藝生態博物館-大溪歷史館'), '大溪歷史館(原四連棟)')
  assert.equal(find('大溪木藝生態博物館-1號館'), '大溪木藝生態博物館')
  assert.equal(find('台灣客家文化館（客家文化發展中心）'), '臺灣客家文化館')
  assert.equal(find('彰化縣立圖書館'), undefined)
})

test('只列今天的展覽；有特展的館和特展都排前面', () => {
  const museums = [museum('甲博物館', 99), museum('乙博物館', 1), museum('國立故宮博物院', 5)]
  const shows = [
    { title: '甲常設展', start: '2026/01/01', end: '2026/12/31', place: '甲博物館' },
    { title: '乙常設展', start: '2026/01/01', end: '2026/12/31', place: '乙博物館' },
    { title: '乙特展', start: '2026/12/01', end: '2026/12/24', place: '乙博物館' },
    { title: '乙特展', start: '2026/12/01', end: '2026/12/24', place: '乙博物館 2 樓' },
    { title: '已結束', start: '2026/01/01', end: '2026/12/23', place: '甲博物館' },
    { title: '還沒開始', start: '2026/12/25', end: '2027/01/01', place: '甲博物館' },
    { title: '線上展', start: '2026/01/01', end: '2027/01/01', place: '甲博物館' },
    { title: '故宮自己的', start: '2020/01/01', end: '', museum: '國立故宮博物院' },
    { title: '文化部寫的故宮', start: '2026/12/01', end: '2027/01/01', place: '國立故宮博物院' },
  ]
  const result = museumsOnShow(museums, shows, '2026/12/24').map((item) => [
    item.museum.name,
    item.shows.map((show) => show.title),
  ])
  assert.deepEqual(result, [
    ['乙博物館', ['乙特展', '乙常設展']],
    ['甲博物館', ['甲常設展']],
    ['國立故宮博物院', ['故宮自己的']],
  ])
})

test('分得出特展、常設，和看不出來的', () => {
  const kind = (title, start, end, unsure) => showKind({ title, start, end, unsure })
  assert.equal(kind('甲', '2026/12/01', '2027/02/01'), '特展')
  assert.equal(kind('甲特展', '2026/01/01', '2026/12/31', true), '特展')
  assert.equal(kind('甲', '2026/01/01', '2026/12/31', true), '展覽')
  assert.equal(kind('甲', '2026/01/01', ''), '常設')
  assert.equal(kind('甲', '2010/01/01', '2030/01/01'), '常設')
  assert.equal(kind('甲常設展', '2026/01/01', '2026/12/31', true), '常設')
})
