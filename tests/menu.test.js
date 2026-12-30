import test from 'node:test'
import assert from 'node:assert/strict'
import { statSync } from 'node:fs'
import { richMenu } from '../src/menu.js'

test('六格選單剛好鋪滿整張圖，不重疊', () => {
  const { size, areas } = richMenu
  assert.equal(areas.length, 6)
  const total = areas.reduce((sum, { bounds }) => sum + bounds.width * bounds.height, 0)
  assert.equal(total, size.width * size.height)
  for (const { bounds } of areas) {
    assert.ok(bounds.x + bounds.width <= size.width && bounds.y + bounds.height <= size.height)
    assert.ok(Object.values(bounds).every(Number.isInteger), 'LINE 只接受整數')
  }
})

test('選單圖片存在，而且不超過 LINE 規定的 1 MB', () => {
  const { size } = statSync(new URL('../images/menu.png', import.meta.url))
  assert.ok(size > 0 && size <= 1024 * 1024)
})
