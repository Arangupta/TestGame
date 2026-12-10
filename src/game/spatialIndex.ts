import type { ColliderBox } from './types';

interface IndexedCollider {
  box: ColliderBox;
  stamp: number;
}

/**
 * Uniform 2D Spatial Hash Grid for O(1) broad-phase collider lookups
 * across circles, AABBs, and 2D ray/LOS segments with zero per-query allocations.
 */
export class SpatialHashGrid {
  public readonly cellSize: number;
  private readonly invCellSize: number;
  private readonly cells = new Map<number, IndexedCollider[]>();
  private readonly entries: IndexedCollider[] = [];
  private queryStamp = 1;

  constructor(cellSize = 32) {
    this.cellSize = Math.max(4, cellSize);
    this.invCellSize = 1 / this.cellSize;
  }

  private hashCell(cx: number, cz: number): number {
    // Shift signed grid coords into positive 16-bit integer lanes (supports +/-32,767 cells = >1,000km)
    const sx = (cx + 32768) & 0xffff;
    const sz = (cz + 32768) & 0xffff;
    return sx * 65536 + sz;
  }

  public clear(): void {
    this.cells.clear();
    this.entries.length = 0;
  }

  public get size(): number {
    return this.entries.length;
  }

  public insert(box: ColliderBox): void {
    const entry: IndexedCollider = { box, stamp: 0 };
    this.entries.push(entry);

    const minCx = Math.floor((box.x - box.halfW) * this.invCellSize);
    const maxCx = Math.floor((box.x + box.halfW) * this.invCellSize);
    const minCz = Math.floor((box.z - box.halfD) * this.invCellSize);
    const maxCz = Math.floor((box.z + box.halfD) * this.invCellSize);

    for (let cx = minCx; cx <= maxCx; cx++) {
      for (let cz = minCz; cz <= maxCz; cz++) {
        const key = this.hashCell(cx, cz);
        let bucket = this.cells.get(key);
        if (!bucket) {
          bucket = [];
          this.cells.set(key, bucket);
        }
        bucket.push(entry);
      }
    }
  }

  public insertAll(boxes: readonly ColliderBox[]): void {
    for (let i = 0; i < boxes.length; i++) {
      this.insert(boxes[i]);
    }
  }

  public queryAabb(
    minX: number,
    minZ: number,
    maxX: number,
    maxZ: number,
    out: ColliderBox[] = [],
  ): ColliderBox[] {
    out.length = 0;
    const stamp = ++this.queryStamp;

    const minCx = Math.floor(minX * this.invCellSize);
    const maxCx = Math.floor(maxX * this.invCellSize);
    const minCz = Math.floor(minZ * this.invCellSize);
    const maxCz = Math.floor(maxZ * this.invCellSize);

    for (let cx = minCx; cx <= maxCx; cx++) {
      for (let cz = minCz; cz <= maxCz; cz++) {
        const bucket = this.cells.get(this.hashCell(cx, cz));
        if (!bucket) continue;
        for (let i = 0; i < bucket.length; i++) {
          const entry = bucket[i];
          if (entry.stamp !== stamp) {
            entry.stamp = stamp;
            out.push(entry.box);
          }
        }
      }
    }
    return out;
  }

  public queryCircle(
    x: number,
    z: number,
    radius: number,
    out: ColliderBox[] = [],
  ): ColliderBox[] {
    return this.queryAabb(x - radius, z - radius, x + radius, z + radius, out);
  }

  /**
   * Walks every grid cell touched by the segment (ax, az) -> (bx, bz)
   * using supercover 2D DDA traversal so long-range LOS & projectile checks
   * only inspect colliders along the ray corridor.
   */
  public querySegment(
    ax: number,
    az: number,
    bx: number,
    bz: number,
    out: ColliderBox[] = [],
  ): ColliderBox[] {
    out.length = 0;
    const stamp = ++this.queryStamp;

    let cx = Math.floor(ax * this.invCellSize);
    let cz = Math.floor(az * this.invCellSize);
    const endCx = Math.floor(bx * this.invCellSize);
    const endCz = Math.floor(bz * this.invCellSize);

    const pushBucket = (cellX: number, cellZ: number) => {
      const bucket = this.cells.get(this.hashCell(cellX, cellZ));
      if (!bucket) return;
      for (let i = 0; i < bucket.length; i++) {
        const entry = bucket[i];
        if (entry.stamp !== stamp) {
          entry.stamp = stamp;
          out.push(entry.box);
        }
      }
    };

    pushBucket(cx, cz);
    if (cx === endCx && cz === endCz) {
      return out;
    }

    const dx = bx - ax;
    const dz = bz - az;
    const stepX = dx >= 0 ? 1 : -1;
    const stepZ = dz >= 0 ? 1 : -1;

    const tDeltaX = Math.abs(dx) > 1e-6 ? this.cellSize / Math.abs(dx) : Infinity;
    const tDeltaZ = Math.abs(dz) > 1e-6 ? this.cellSize / Math.abs(dz) : Infinity;

    const nextGridX = (cx + (stepX > 0 ? 1 : 0)) * this.cellSize;
    const nextGridZ = (cz + (stepZ > 0 ? 1 : 0)) * this.cellSize;

    let tMaxX = Math.abs(dx) > 1e-6 ? (nextGridX - ax) / dx : Infinity;
    let tMaxZ = Math.abs(dz) > 1e-6 ? (nextGridZ - az) / dz : Infinity;

    // Safety cap against extreme out-of-bounds rays
    const maxSteps = Math.abs(endCx - cx) + Math.abs(endCz - cz) + 4;
    for (let step = 0; step < maxSteps && (cx !== endCx || cz !== endCz); step++) {
      if (Math.abs(tMaxX - tMaxZ) < 1e-5) {
        cx += stepX;
        cz += stepZ;
        tMaxX += tDeltaX;
        tMaxZ += tDeltaZ;
        pushBucket(cx - stepX, cz);
        pushBucket(cx, cz - stepZ);
      } else if (tMaxX < tMaxZ) {
        cx += stepX;
        tMaxX += tDeltaX;
      } else {
        cz += stepZ;
        tMaxZ += tDeltaZ;
      }
      pushBucket(cx, cz);
    }

    return out;
  }
}
