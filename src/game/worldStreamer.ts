import * as THREE from 'three';
import { createBuildingGroup } from './models';
import type { BuildingFootprint } from './worldExpansion';

export const STREAM_CHUNK_SIZE = 160;
export const STREAM_LOAD_RADIUS = 380;
export const STREAM_UNLOAD_RADIUS = 460;
export const STREAM_CACHE_CAPACITY = 44;

export interface ChunkRecord<T> {
  key: string;
  cx: number;
  cz: number;
  centerX: number;
  centerZ: number;
  items: T[];
}

export function computeChunkCoords(
  x: number,
  z: number,
  chunkSize = STREAM_CHUNK_SIZE,
): { cx: number; cz: number } {
  return {
    cx: Math.floor(x / chunkSize),
    cz: Math.floor(z / chunkSize),
  };
}

export function getChunkKey(cx: number, cz: number): string {
  return `${cx}:${cz}`;
}

export function computeChunkStreamingPlan<T>(
  chunks: readonly ChunkRecord<T>[],
  activeKeys: ReadonlySet<string>,
  focusX: number,
  focusZ: number,
  loadRadius = STREAM_LOAD_RADIUS,
  unloadRadius = STREAM_UNLOAD_RADIUS,
): { toActivate: ChunkRecord<T>[]; toDeactivate: ChunkRecord<T>[] } {
  const toActivate: { chunk: ChunkRecord<T>; distSq: number }[] = [];
  const toDeactivate: ChunkRecord<T>[] = [];
  const loadSq = loadRadius * loadRadius;
  const unloadSq = unloadRadius * unloadRadius;

  for (let i = 0; i < chunks.length; i++) {
    const chunk = chunks[i];
    const dx = chunk.centerX - focusX;
    const dz = chunk.centerZ - focusZ;
    const distSq = dx * dx + dz * dz;
    const isActive = activeKeys.has(chunk.key);

    if (!isActive && distSq <= loadSq) {
      toActivate.push({ chunk, distSq });
    } else if (isActive && distSq > unloadSq) {
      toDeactivate.push(chunk);
    }
  }

  toActivate.sort((a, b) => a.distSq - b.distSq);
  return {
    toActivate: toActivate.map((entry) => entry.chunk),
    toDeactivate,
  };
}

interface IndexedBuilding {
  building: BuildingFootprint;
  lodIndex: number;
  buildingOrder: number;
}

interface CachedChunkVisual {
  group: THREE.Group;
  wallMeshes: THREE.Object3D[];
}

export class WorldStreamer {
  private readonly scene: THREE.Scene;
  private readonly maxAniso: number;
  private readonly facadeSaffron: THREE.CanvasTexture;
  private readonly facadeCyan: THREE.CanvasTexture;
  private readonly chunkSize: number;
  private readonly chunks: ChunkRecord<IndexedBuilding>[] = [];
  private readonly chunkMap = new Map<string, ChunkRecord<IndexedBuilding>>();
  private readonly activeKeys = new Set<string>();
  private readonly cachedVisuals = new Map<string, CachedChunkVisual>();
  private readonly skylineLodMesh: THREE.InstancedMesh;
  private readonly buildingCount: number;
  private readonly activeObstacleMeshes: THREE.Object3D[] = [];
  private obstaclesDirty = true;

  // Pre-allocated scratch math (zero GC on streaming updates)
  private readonly _dummy = new THREE.Object3D();
  private readonly _zeroMat = new THREE.Matrix4().makeScale(0, 0, 0);

  constructor(
    scene: THREE.Scene,
    outerBuildings: readonly BuildingFootprint[],
    maxAniso: number,
    facadeSaffron: THREE.CanvasTexture,
    facadeCyan: THREE.CanvasTexture,
    chunkSize = STREAM_CHUNK_SIZE,
  ) {
    this.scene = scene;
    this.maxAniso = maxAniso;
    this.facadeSaffron = facadeSaffron;
    this.facadeCyan = facadeCyan;
    this.chunkSize = chunkSize;
    this.buildingCount = outerBuildings.length;

    // Single global far-LOD InstancedMesh for all distant outer skyline blocks (1 draw call)
    const lodGeo = new THREE.BoxGeometry(1, 1, 1);
    lodGeo.translate(0, 0.5, 0);
    const lodMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.72,
      metalness: 0.25,
      envMapIntensity: 0.28,
    });

    this.skylineLodMesh = new THREE.InstancedMesh(
      lodGeo,
      lodMat,
      Math.max(1, outerBuildings.length),
    );
    this.skylineLodMesh.frustumCulled = false;

    const color = new THREE.Color();
    for (let i = 0; i < outerBuildings.length; i++) {
      const b = outerBuildings[i];
      this.setLodInstanceVisible(i, b, true);

      if (b.style === 'skyscraper' || b.style === 'airport_tower') {
        color.setHex(0x1e334d);
      } else if (b.style === 'mall' || b.style === 'nightclub') {
        color.setHex(0x28213d);
      } else if (b.style === 'industrial' || b.style === 'airport_hangar' || b.style === 'harbour_crane') {
        color.setHex(0x3a4352);
      } else if (b.style === 'residential' || b.style === 'park_pavilion') {
        color.setHex(0x6e665c);
      } else if (b.style === 'police_hq') {
        color.setHex(0x1d3b72);
      } else if (b.style === 'hospital') {
        color.setHex(0xcbd5e1);
      } else {
        color.setHex(0x272d3d);
      }
      this.skylineLodMesh.setColorAt(i, color);

      const { cx, cz } = computeChunkCoords(b.x, b.z, this.chunkSize);
      const key = getChunkKey(cx, cz);
      let chunk = this.chunkMap.get(key);
      if (!chunk) {
        chunk = {
          key,
          cx,
          cz,
          centerX: (cx + 0.5) * this.chunkSize,
          centerZ: (cz + 0.5) * this.chunkSize,
          items: [],
        };
        this.chunkMap.set(key, chunk);
        this.chunks.push(chunk);
      }
      chunk.items.push({ building: b, lodIndex: i, buildingOrder: i });
    }

    if (outerBuildings.length === 0) {
      this.skylineLodMesh.setMatrixAt(0, this._zeroMat);
    }
    this.skylineLodMesh.instanceMatrix.needsUpdate = true;
    if (this.skylineLodMesh.instanceColor) {
      this.skylineLodMesh.instanceColor.needsUpdate = true;
    }
    this.scene.add(this.skylineLodMesh);
  }

  private setLodInstanceVisible(
    index: number,
    b: BuildingFootprint,
    visible: boolean,
  ): void {
    if (!visible) {
      this.skylineLodMesh.setMatrixAt(index, this._zeroMat);
      return;
    }
    this._dummy.position.set(b.x, 0, b.z);
    this._dummy.rotation.set(0, 0, 0);
    this._dummy.scale.set(b.w, b.h, b.d);
    this._dummy.updateMatrix();
    this.skylineLodMesh.setMatrixAt(index, this._dummy.matrix);
  }

  private getOrBuildChunkVisual(chunk: ChunkRecord<IndexedBuilding>): CachedChunkVisual {
    const cached = this.cachedVisuals.get(chunk.key);
    if (cached) {
      // Refresh LRU ordering
      this.cachedVisuals.delete(chunk.key);
      this.cachedVisuals.set(chunk.key, cached);
      return cached;
    }

    const chunkGroup = new THREE.Group();
    const wallMeshes: THREE.Object3D[] = [];
    for (let i = 0; i < chunk.items.length; i++) {
      const { building, buildingOrder } = chunk.items[i];
      const tex = buildingOrder % 2 === 0 ? this.facadeSaffron : this.facadeCyan;
      const bGroup = createBuildingGroup(building, this.maxAniso, tex);
      chunkGroup.add(bGroup);
      if (bGroup.children[0]) {
        wallMeshes.push(bGroup.children[0]);
      }
    }

    const entry: CachedChunkVisual = { group: chunkGroup, wallMeshes };
    this.cachedVisuals.set(chunk.key, entry);

    // Evict oldest inactive chunk if cache exceeds cap
    if (this.cachedVisuals.size > STREAM_CACHE_CAPACITY) {
      for (const [oldKey, oldEntry] of this.cachedVisuals) {
        if (!this.activeKeys.has(oldKey)) {
          this.disposeChunkVisual(oldEntry);
          this.cachedVisuals.delete(oldKey);
          if (this.cachedVisuals.size <= STREAM_CACHE_CAPACITY) break;
        }
      }
    }

    return entry;
  }

  private disposeChunkVisual(entry: CachedChunkVisual): void {
    this.scene.remove(entry.group);
    entry.group.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.geometry?.dispose();
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        for (const mat of mats) {
          if (!mat) continue;
          const std = mat as THREE.MeshStandardMaterial;
          if (std.map && std.map !== this.facadeSaffron && std.map !== this.facadeCyan) {
            std.map.dispose();
          }
          mat.dispose();
        }
      }
    });
  }

  public update(
    focusX: number,
    focusZ: number,
    maxActivationsPerCall = 2,
  ): boolean {
    if (this.buildingCount === 0) return false;

    const { toActivate, toDeactivate } = computeChunkStreamingPlan(
      this.chunks,
      this.activeKeys,
      focusX,
      focusZ,
    );

    let lodDirty = false;
    let changed = false;

    for (let i = 0; i < toDeactivate.length; i++) {
      const chunk = toDeactivate[i];
      this.activeKeys.delete(chunk.key);
      const visual = this.cachedVisuals.get(chunk.key);
      if (visual) {
        this.scene.remove(visual.group);
      }
      for (let k = 0; k < chunk.items.length; k++) {
        const item = chunk.items[k];
        this.setLodInstanceVisible(item.lodIndex, item.building, true);
      }
      lodDirty = true;
      changed = true;
    }

    const limit = Math.min(toActivate.length, maxActivationsPerCall);
    for (let i = 0; i < limit; i++) {
      const chunk = toActivate[i];
      const visual = this.getOrBuildChunkVisual(chunk);
      this.activeKeys.add(chunk.key);
      this.scene.add(visual.group);
      for (let k = 0; k < chunk.items.length; k++) {
        const item = chunk.items[k];
        this.setLodInstanceVisible(item.lodIndex, item.building, false);
      }
      lodDirty = true;
      changed = true;
    }

    if (lodDirty) {
      this.skylineLodMesh.instanceMatrix.needsUpdate = true;
    }
    if (changed) {
      this.obstaclesDirty = true;
    }
    return changed;
  }

  public getActiveObstacleMeshes(): readonly THREE.Object3D[] {
    if (!this.obstaclesDirty) return this.activeObstacleMeshes;
    this.activeObstacleMeshes.length = 0;
    for (const key of this.activeKeys) {
      const visual = this.cachedVisuals.get(key);
      if (visual) {
        for (let i = 0; i < visual.wallMeshes.length; i++) {
          this.activeObstacleMeshes.push(visual.wallMeshes[i]);
        }
      }
    }
    this.obstaclesDirty = false;
    return this.activeObstacleMeshes;
  }

  public getStats(): {
    totalChunks: number;
    activeChunks: number;
    cachedChunks: number;
    totalBuildings: number;
  } {
    return {
      totalChunks: this.chunks.length,
      activeChunks: this.activeKeys.size,
      cachedChunks: this.cachedVisuals.size,
      totalBuildings: this.buildingCount,
    };
  }

  public dispose(): void {
    for (const entry of this.cachedVisuals.values()) {
      this.disposeChunkVisual(entry);
    }
    this.cachedVisuals.clear();
    this.activeKeys.clear();
    this.activeObstacleMeshes.length = 0;
    this.scene.remove(this.skylineLodMesh);
    this.skylineLodMesh.geometry.dispose();
    (this.skylineLodMesh.material as THREE.Material).dispose();
  }
}
