import assert from 'node:assert/strict'
import * as T from 'three'
import { makeGallery } from '../src/gallery.js'

// 只替代需要 WebGL 和 DOM 的材质加载，保留真实相框、相机和射线拾取。
T.PMREMGenerator.prototype.fromScene = () => ({ texture: new T.Texture() })
T.TextureLoader.prototype.load = () => {}
globalThis.document = { createElement: () => ({ getContext: () => ({ fillRect() {} }) }) }

const camera = new T.PerspectiveCamera(40, 1.6, .3, 150)
camera.position.z = 30
camera.updateMatrixWorld()
const items = [{ id: 'a' }, { id: 'b' }]
const idle = { active: false }
const fist = { active: false, gesture: 'fist' }

for (const reduce of [false, true]) {
  const gallery = makeGallery(reduce, { capabilities: { getMaxAnisotropy: () => 1 } })
  gallery.update(items)
  const [a, b] = gallery.root.children
  const point = card => {
    const { x, y } = card.getWorldPosition(new T.Vector3()).project(camera)
    return { active: true, gesture: 'hover', x, y }
  }
  const tick = input => gallery.frame(camera, input, 0, 1 / 60, 0)
  const origin = point(a)
  const other = point(b)
  assert.equal(tick(origin), true)
  const moved = a.position.z
  // 锁定时即使光标移到另一张、捏合、松开、完全丢手，也不再拾取。
  const box = b.children[0].children[2]
  const raycast = box.raycast
  box.raycast = () => assert.fail('unexpected raycast while viewing')
  for (const input of [other, { ...other, gesture: 'pinch' }, other, idle]) {
    for (let i = 0; i < 60; i++) assert.equal(tick(input), true)
  }
  box.raycast = raycast
  assert.ok(a.position.z > moved && a.scale.x > 1.29 && b.scale.x < .9)
  assert.equal(tick(fist), false)
  for (let i = 0; i < 90; i++) assert.equal(tick(origin), false)
  assert.equal(tick({ ...origin, x: -.9 }), false)
  assert.equal(tick(origin), true)
  gallery.update(items.slice(1))
  assert.equal(tick(idle), false)
  assert.equal(gallery.tap(camera, other.x, other.y, true), true)
  for (let i = 0; i < 60; i++) assert.equal(tick(idle), true)
  const preview = point(b)
  assert.equal(gallery.tap(camera, preview.x, preview.y, true), true)
  assert.equal(tick(idle), false)
  gallery.dispose()
}
console.log('PASS: photo lock, fist dismissal, re-entry, removal and touch')
