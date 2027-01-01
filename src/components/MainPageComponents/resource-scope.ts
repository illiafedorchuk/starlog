// One owner for GPU resources, including shared textures and materials.
export class ResourceScope {
  private readonly resources = new Set<{ dispose(): void }>();

  own<T extends { dispose(): void }>(resource: T): T {
    this.resources.add(resource);
    return resource;
  }

  dispose() {
    for (const resource of this.resources) resource.dispose();
    this.resources.clear();
  }
}
git commit -m "redesign: redesign scene in main page"    
