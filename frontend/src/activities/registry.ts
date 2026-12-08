import type { ActivityPlugin } from "./types";

const registry: Record<string, ActivityPlugin> = {};

export const activityRegistry: Readonly<Record<string, ActivityPlugin>> = registry;

export function getActivityPlugin(slug: string): ActivityPlugin | undefined {
  return Object.hasOwn(registry, slug) ? registry[slug] : undefined;
}

export function listActivityPlugins(): readonly ActivityPlugin[] {
  return Object.values(registry);
}
