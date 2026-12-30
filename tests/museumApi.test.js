import test from 'node:test'
import assert from 'node:assert/strict'
import { findCityInAddress, normalizeMuseum, toTel, toUrl } from '../src/museumApi.js'
import { sampleMuseums } from './sample.js'

test('沒填縣市時，從地址找出縣市', () => {
  assert.equal(findCityInAddress('100012-臺北市中正區中山南路21號'), '臺北市')
  assert.equal(findCityInAddress('台中市西區'), '臺中市')
  const [, , memorialHall] = sampleMuseums()
  assert.equal(memorialHall.city, '臺北市')
})

test('網址去掉空白，不是 http 開頭的不要', () => {
  assert.equal(
    toUrl(' https://www.facebook.com/cofch.khm/ '),
    'https://www.facebook.com/cofch.khm/',
  )
  assert.equal(toUrl('www.example.com'), '')
  assert.equal(toUrl(''), '')
  assert.equal(toUrl(undefined), '')
})

test('沒有官網時改用臉書', () => {
  const [, jiancheng] = sampleMuseums()
  assert.equal(jiancheng.website, 'https://www.facebook.com/cofch.khm/')
})

test('電話轉成撥號連結', () => {
  assert.equal(toTel('(07)521-8900'), 'tel:075218900')
  assert.equal(toTel('02-2343-1100轉123'), 'tel:0223431100')
  assert.equal(toTel('02-1234-5678、02-8765-4321'), 'tel:0212345678')
  assert.equal(toTel('無'), '')
})

test('電話裡的分機要去掉', () => {
  assert.equal(toTel('07-6262620-2806'), 'tel:076262620')
  assert.equal(toTel('02-23945185分機857'), 'tel:0223945185')
  assert.equal(toTel('02-33662463-102'), 'tel:0233662463')
  assert.equal(toTel('+886-2-2272-2181 ext.2454; ext.1422'), 'tel:0222722181')
  assert.equal(toTel('07-5312560#337'), 'tel:075312560')
  assert.equal(toTel('0800-000-123'), 'tel:0800000123')
  assert.equal(toTel('04-723-8595*7120或*4561'), 'tel:047238595')
})

test('全形數字和沒有加號的國碼也能處理', () => {
  assert.equal(toTel('０２－２７３２４０８４'), 'tel:0227324084')
  assert.equal(toTel('886-2-2881-2021'), 'tel:0228812021')
})

test('座標是字串要轉成數字，空的變成 null', () => {
  const [hamasen, , , woodRoom] = sampleMuseums()
  assert.equal(hamasen.lat, 22.620758)
  assert.equal(woodRoom.lat, null)
})

test('連續空白、全形空白、Tab 都整理掉', () => {
  const museum = normalizeMuseum({ name: ' 測試館\u3000', ticketPrice: '全票\t100元  半票 50元' })
  assert.equal(museum.name, '測試館')
  assert.equal(museum.ticket, '全票 100元 半票 50元')
})

test('地址和電話的全形數字轉成半形', () => {
  const museum = normalizeMuseum({
    name: '館',
    address: '臺北市１３４號',
    phone: '０２－２７３２４０８４',
  })
  assert.equal(museum.address, '臺北市134號')
  assert.equal(museum.phone, '02-27324084')
})
