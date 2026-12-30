import test from 'node:test'
import assert from 'node:assert/strict'
import { shortTicket } from '../src/ticket.js'

test('只留一般民眾的票價，並提示有免費對象', () => {
  assert.equal(
    shortTicket('全票 一般觀眾 50元 優待票 學生 25元 免費 未滿6歲兒童 免費'),
    '一般 50 元，部分對象免費',
  )
})

test('有好幾個展場時，顯示票價範圍', () => {
  assert.equal(
    shortTicket('天文展示館 一般觀眾 50元 星象劇場 一般觀眾 130元 星象劇場 學生 100元'),
    '一般 50～130 元',
  )
})

test('不會把長者票、團體票當成一般票價', () => {
  assert.equal(
    shortTicket('特展 12 歲以上單人票。 149元 特展 12歲以下幼童、成人65歲以上 99元'),
    '一般 149 元',
  )
  assert.equal(
    shortTicket('參觀券 一般觀眾（10人(含)以上團體另加收30元) 150元 團體票 10人以上團體 120元'),
    '一般 150 元',
  )
})

test('全部免費：有條件就保留條件', () => {
  assert.equal(shortTicket('免費 大眾 免費'), '免費參觀')
  assert.equal(shortTicket('特展區免費 僅預約導覽開放入場 免費'), '特展區免費，僅預約導覽開放入場')
})

test('沒有資料就不顯示，看不懂的格式請對方洽館方', () => {
  assert.equal(shortTicket(''), '')
  assert.equal(shortTicket('依現場公告'), '請洽館方')
})
