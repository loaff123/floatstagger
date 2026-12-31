// Run with node tests/history.mjs. Seed 154911 generates 120 narrow, long
// charts (widths 6–9, rounds 5–22, limits 1–5) with random pins and blocks.
import assert from 'node:assert/strict'
import { solve } from '../engine.mjs'

const seed = 154911, total = 120
let state = seed
function random() {
  state = (Math.imul(state, 1664525) + 1013904223) >>> 0
  return state / 2 ** 32
}

function chart(index) {
  const width = 6 + Math.floor(random() * 4)
  const height = 5 + Math.floor(random() * 18)
  const limit = 1 + Math.floor(random() * 5)
  const flip = [0, .05, .15, .25, .45][index % 5]
  const rows = [], on = [], off = []
  let yarn = 'A'
  for (let i = 0; i < height; i++) {
    let row = ''
    for (let j = 0; j < width; j++) {
      const lock = random(), id = i * width + j + 1
      if (lock < .04) on.push(id)
      else if (lock > .93) off.push(id)
      if (random() < flip) yarn = yarn === 'A' ? 'B' : 'A'
      row += yarn
    }
    rows.push(row)
  }
  return { rows, limit, on, off }
}

function compare(a, b) {
  return a.count - b.count || a.score - b.score
}

// Keep the best prefix for every trailing free float and catch history.
// These determine all future constraints and score increments. Bit zero
// marks the previous stitch, so a new catch sees offsets W−1, W and W+1
// in bits W−2, W−1 and W. Carry both quantities across the round marker.
function oracle({ rows, limit, on, off }) {
  const width = rows[0].length, stride = 1 << (width + 1)
  const stack = 1 << (width - 1)
  const stitches = [...rows.join('')].reverse()
  let current = new Map([[0, { count: 0, score: 0, ways: 1n }]])
  for (let i = 0; i < stitches.length; i++) {
    const next = new Map()
    const min = Number(on.includes(i + 1)), max = Number(!off.includes(i + 1))
    for (const [key, prefix] of current) {
      const bits = key % stride
      const run = stitches[i] === stitches[i - 1] ? Math.floor(key / stride) : 0
      const penalty = (bits & stack ? 2 : 0) + (bits & (stack >> 1) ? 1 : 0)
        + (bits & (stack << 1) ? 1 : 0)
      for (let take = min; take <= max; take++) {
        const length = take ? 0 : run + 1
        if (length > limit) continue
        const id = length * stride + (bits * 2 + take) % stride
        const candidate = {
          count: prefix.count + take,
          score: prefix.score + take * penalty,
          ways: prefix.ways
        }
        const old = next.get(id)
        if (!old || compare(candidate, old) < 0) next.set(id, candidate)
        else if (compare(candidate, old) === 0) old.ways += candidate.ways
      }
    }
    current = next
  }
  let best = null
  for (const value of current.values()) {
    if (!best || compare(value, best) < 0) best = { ...value }
    else if (compare(value, best) === 0) best.ways += value.ways
  }
  return best
}

const stats = { seed, total, exact: 0, impossible: 0, limited: 0, exactTied: 0 }
for (let i = 0; i < total; i++) {
  const input = chart(i), expected = oracle(input), result = solve(input)
  const label = 'history case ' + i
  if (!expected) {
    assert.equal(result.status, 'impossible', label)
    assert.equal(result.plan, null, label)
    assert.equal(result.ties, null, label)
  } else {
    for (const plan of [result.plan, result.greedy, result.balanced]) {
      assert.equal(plan?.catches.length, expected.count, label)
      assert.ok(plan.score >= expected.score, label)
    }
    if (result.status === 'limited') {
      assert.equal(result.reason, 'budget', label)
      assert.equal(result.ties, null, label)
    } else {
      assert.equal(result.status, 'exact', label)
      assert.equal(result.plan.score, expected.score, label)
      assert.equal(result.ties, String(expected.ways), label)
      if (expected.ways > 1n) stats.exactTied++
    }
  }
  stats[result.status]++
}
assert.ok(stats.exact >= 100 && stats.exactTied > 0 && stats.impossible > 0)
console.log(JSON.stringify(stats))
