import assert from 'node:assert/strict';
import test from 'node:test';
import {
  computeChunkCoords,
  computeChunkStreamingPlan,
  getChunkKey,
  STREAM_CHUNK_SIZE,
  STREAM_LOAD_RADIUS,
  STREAM_UNLOAD_RADIUS,
  type ChunkRecord,
} from './worldStreamer';

test('computeChunkCoords and getChunkKey map world coordinates deterministically', () => {
  assert.deepEqual(computeChunkCoords(0, 0), { cx: 0, cz: 0 });
  assert.deepEqual(computeChunkCoords(STREAM_CHUNK_SIZE - 1, -1), { cx: 0, cz: -1 });
  assert.deepEqual(computeChunkCoords(-STREAM_CHUNK_SIZE * 2, STREAM_CHUNK_SIZE * 3), {
    cx: -2,
    cz: 3,
  });
  assert.equal(getChunkKey(-2, 3), '-2:3');
});

test('computeChunkStreamingPlan activates nearby chunks closest-first and applies unload hysteresis', () => {
  const chunks: ChunkRecord<string>[] = [
    { key: '0:0', cx: 0, cz: 0, centerX: 80, centerZ: 80, items: ['a'] },
    { key: '1:0', cx: 1, cz: 0, centerX: 240, centerZ: 80, items: ['b'] },
    { key: '2:0', cx: 2, cz: 0, centerX: 400, centerZ: 80, items: ['c'] },
    { key: '3:0', cx: 3, cz: 0, centerX: 560, centerZ: 80, items: ['d'] },
  ];

  // Focus at (0, 80):
  // dist to 0:0 = 80 (<= load 380)
  // dist to 1:0 = 240 (<= load 380)
  // dist to 2:0 = 400 (between load 380 and unload 460 -> hysteresis band)
  // dist to 3:0 = 560 (> unload 460)
  const activeKeys = new Set<string>(['2:0', '3:0']);
  const plan = computeChunkStreamingPlan(
    chunks,
    activeKeys,
    0,
    80,
    STREAM_LOAD_RADIUS,
    STREAM_UNLOAD_RADIUS,
  );

  assert.deepEqual(
    plan.toActivate.map((c) => c.key),
    ['0:0', '1:0'],
  );
  assert.deepEqual(
    plan.toDeactivate.map((c) => c.key),
    ['3:0'],
  );
});
