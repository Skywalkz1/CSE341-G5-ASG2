import type { ActivityPlugin } from "../types";
import { ColourShapeSortingActivity } from "./ColourShapeSortingActivity";
import { evaluateSortingRound } from "./data";

export const colourShapeSortingPlugin: ActivityPlugin = {
  slug: "colour-shape-sorting",
  activityType: "COLOUR_SHAPE_SORTING",
  title: "Colour & Shape Sorting",
  description: "Sort shapes into matching bins by both colour and shape.",
  defaultPoints: 10,
  preloadAssets: [],
  launch: ColourShapeSortingActivity,
  evaluate: evaluateSortingRound,
};
