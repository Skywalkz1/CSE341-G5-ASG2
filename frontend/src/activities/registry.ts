import { colourShapeSortingPlugin } from "./colour-shape-sorting";
import { emotionMatchingPlugin } from "./emotion-matching";
import { moneyShoppingPlugin } from "./money-shopping";
import type { ActivityPlugin } from "./types";

const registry: Record<string, ActivityPlugin> = {
  [moneyShoppingPlugin.slug]: moneyShoppingPlugin,
  [emotionMatchingPlugin.slug]: emotionMatchingPlugin,
  [colourShapeSortingPlugin.slug]: colourShapeSortingPlugin,
};

export const activityRegistry: Readonly<Record<string, ActivityPlugin>> = registry;

export function getActivityPlugin(slug: string): ActivityPlugin | undefined {
  return Object.hasOwn(registry, slug) ? registry[slug] : undefined;
}

export function listActivityPlugins(): readonly ActivityPlugin[] {
  return Object.values(registry);
}
