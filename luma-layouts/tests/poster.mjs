import { getBrowser, start, ready } from './setup.mjs'
import assert from 'node:assert/strict'
const b = await getBrowser()
try {
  const { p, issues } = await start(b, 1800, 1120, '#/library/compare')
  await ready(p, 3)
  await p.mouse.move(1, 1)
  await p.waitForTimeout(500)
  await p.locator('.boards').screenshot({ path: '.checks/screens/poster.png', animations: 'disabled' })
  await p.close()
  assert.deepEqual(issues, [])
} finally {
  await b.close()
}
