import test from 'node:test'
import assert from 'node:assert/strict'
import { recall, remember } from '../src/memory.js'

const MINUTE = 60 * 1000

test('每個人各記各的，30 分鐘後忘記', () => {
  remember('甲', '銅板', 0)
  remember('乙', '展覽', 0)
  assert.equal(recall('甲', 5 * MINUTE), '銅板')
  assert.equal(recall('乙', 5 * MINUTE), '展覽')
  assert.equal(recall('甲', 31 * MINUTE), '')
  assert.equal(recall('沒用過的人', 0), '')
})

test('傳空字串就是清掉', () => {
  remember('甲', '銅板', 0)
  remember('甲', '', 0)
  assert.equal(recall('甲', 0), '')
})
