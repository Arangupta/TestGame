import assert from 'node:assert/strict';
import test from 'node:test';
import { hasLineOfSight2D, hasLineOfSight2DGrid } from './policeSystem';
import { SpatialHashGrid } from './spatialIndex';
import type { ColliderBox } from './types';
import {
  resolveCircleAabbCollision,
  resolveCircleAabbCollisionGrid,
  STATIC_COLLIDER_GRID,
  STATIC_COLLIDERS,
} from './worldData';

test('SpatialHashGrid circle and segment queries return deterministic matching colliders', () => {
  const grid = new SpatialHashGrid(16);
  const boxes: ColliderBox[] = [
    { id: 'b1', x: 0, z: 0, halfW: 12, halfD: 4, height: 10 },
    { id: 'b2', x: 60, z: 60, halfW: 4, halfD: 4, height: 10 },
    { id: 'b3', x: -45, z: 20, halfW: 5, halfD: 5, height: 10 },
  ];
  grid.insertAll(boxes);

  // Spanning multiple cells should deduplicate b1
  const nearOrigin = grid.queryCircle(10, 0, 6);
  assert.equal(nearOrigin.length, 1);
  assert.equal(nearOrigin[0].id, 'b1');

  // Segment across b1 finds b1 and excludes distant b2/b3
  const segHits = grid.querySegment(-20, -10, 20, 10);
  assert.ok(segHits.some((b) => b.id === 'b1'));
  assert.equal(segHits.some((b) => b.id === 'b2'), false);
});

test('resolveCircleAabbCollisionGrid matches linear resolveCircleAabbCollision across STATIC_COLLIDERS', () => {
  const probes: [number, number, number][] = [
    [0, 13, 0.7],
    [-24, -24.5, 0.7],
    [-21, -24, 1.5],
    [48, -84, 1.6],
    [-132, 104, 1.2],
  ];
  for (const [x, z, r] of probes) {
    const linear = resolveCircleAabbCollision(x, z, r, STATIC_COLLIDERS);
    const indexed = resolveCircleAabbCollisionGrid(x, z, r, STATIC_COLLIDER_GRID);
    assert.equal(indexed.collided, linear.collided);
    assert.ok(Math.abs(indexed.x - linear.x) < 1e-6);
    assert.ok(Math.abs(indexed.z - linear.z) < 1e-6);
  }
});

test('hasLineOfSight2DGrid matches linear hasLineOfSight2D across city sightlines', () => {
  const rays: [number, number, number, number][] = [
    [-10, 0, 10, 0],
    [-40, -40, 40, 40],
    [-28, -28, -28, 28],
    [0, -160, 0, 160],
    [60, -20, 110, 20],
  ];
  for (const [ax, az, bx, bz] of rays) {
    const linear = hasLineOfSight2D(ax, az, bx, bz, STATIC_COLLIDERS, 1.6, 1.6);
    const indexed = hasLineOfSight2DGrid(ax, az, bx, bz, STATIC_COLLIDER_GRID, undefined, 1.6, 1.6);
    assert.equal(indexed, linear);
  }
});
