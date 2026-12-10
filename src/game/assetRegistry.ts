import * as THREE from 'three';

/**
 * Central resource cache & disposal tracker for shared geometries, materials,
 * and procedural textures. Prevents redundant GPU allocations and guards against
 * double-disposal during chunk streaming or full engine teardown.
 */
export class AssetRegistry {
  private readonly geometries = new Map<string, THREE.BufferGeometry>();
  private readonly materials = new Map<string, THREE.Material>();
  private readonly textures = new Map<string, THREE.Texture>();
  private readonly trackedObjects = new Set<object>();

  public getOrCreateGeometry<T extends THREE.BufferGeometry>(
    key: string,
    factory: () => T,
  ): T {
    const existing = this.geometries.get(key);
    if (existing) return existing as T;
    const created = factory();
    this.geometries.set(key, created);
    this.trackedObjects.add(created);
    return created;
  }

  public getOrCreateMaterial<T extends THREE.Material>(
    key: string,
    factory: () => T,
  ): T {
    const existing = this.materials.get(key);
    if (existing) return existing as T;
    const created = factory();
    this.materials.set(key, created);
    this.trackedObjects.add(created);
    return created;
  }

  public getOrCreateTexture<T extends THREE.Texture>(
    key: string,
    factory: () => T,
  ): T {
    const existing = this.textures.get(key);
    if (existing) return existing as T;
    const created = factory();
    this.textures.set(key, created);
    this.trackedObjects.add(created);
    return created;
  }

  public track<T extends THREE.BufferGeometry | THREE.Material | THREE.Texture>(resource: T): T {
    this.trackedObjects.add(resource);
    return resource;
  }

  public isTracked(resource: unknown): boolean {
    return resource !== null && typeof resource === 'object' && this.trackedObjects.has(resource);
  }

  public stats(): { geometries: number; materials: number; textures: number; tracked: number } {
    return {
      geometries: this.geometries.size,
      materials: this.materials.size,
      textures: this.textures.size,
      tracked: this.trackedObjects.size,
    };
  }

  public disposeAll(): void {
    for (const item of this.trackedObjects) {
      const disposable = item as { dispose?: () => void };
      if (typeof disposable.dispose === 'function') {
        disposable.dispose();
      }
    }
    this.geometries.clear();
    this.materials.clear();
    this.textures.clear();
    this.trackedObjects.clear();
  }
}
