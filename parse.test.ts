import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parse } from './parse.ts';

const NOW = new Date('2025-01-08T09:00:00.000Z');
const iso = (s: string, now = NOW) => parse(s, now).toISOString();

test('spec examples', () => {
  assert.equal(iso('now()+1d'), '2025-01-09T09:00:00.000Z');
  assert.equal(iso('now()+8d'), '2025-01-16T09:00:00.000Z');
  assert.equal(iso('now()+10d+12h'), '2025-01-18T21:00:00.000Z');
  assert.equal(iso('now()-2d+12h'), '2025-01-06T21:00:00.000Z');
});

test('bare now() returns now', () => {
  assert.equal(iso('now()'), NOW.toISOString());
});

test('all units', () => {
  assert.equal(iso('now()+30s'), '2025-01-08T09:00:30.000Z');
  assert.equal(iso('now()+90m'), '2025-01-08T10:30:00.000Z');
  assert.equal(iso('now()-9h'), '2025-01-08T00:00:00.000Z');
  assert.equal(iso('now()+1mon'), '2025-02-08T09:00:00.000Z');
  assert.equal(iso('now()+1y'), '2026-01-08T09:00:00.000Z');
});

test('mon is not confused with m', () => {
  assert.equal(iso('now()+1m'), '2025-01-08T09:01:00.000Z');
  assert.equal(iso('now()+1mon+1m'), '2025-02-08T09:01:00.000Z');
});

test('month rollover and clamping', () => {
  const jan31 = new Date('2025-01-31T09:00:00.000Z');
  assert.equal(iso('now()+1mon', jan31), '2025-02-28T09:00:00.000Z');
  assert.equal(iso('now()+13mon', NOW), '2026-02-08T09:00:00.000Z');
  assert.equal(iso('now()-9mon', NOW), '2024-04-08T09:00:00.000Z');
  const leap = new Date('2024-02-29T00:00:00.000Z');
  assert.equal(iso('now()+1y', leap), '2025-02-28T00:00:00.000Z');
});

test('DST-independent (pure UTC)', () => {
  const d = new Date('2025-03-08T12:00:00.000Z');
  assert.equal(iso('now()+1d', d), '2025-03-09T12:00:00.000Z');
});

test('uses real clock by default', () => {
  const before = Date.now();
  const t = parse('now()').getTime();
  assert.ok(t >= before && t <= Date.now());
});

test('invalid input throws', () => {
  for (const bad of ['', 'now', 'now()+', 'now()+d', 'now()1d', 'now()+1x', 'now()+1.5d', 'later()+1d', 'now()+1d+', 'now() + 1d', 'now()+1d junk']) {
    assert.throws(() => parse(bad, NOW), /Invalid time expression/, bad);
  }
});
