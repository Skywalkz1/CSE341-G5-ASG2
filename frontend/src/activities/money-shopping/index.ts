import type { ActivityPlugin } from "../types";
import { MONEY_PRELOAD_ASSETS, evaluateMoneyRound } from "./data";
import { MoneyShoppingActivity } from "./MoneyShoppingActivity";

export const moneyShoppingPlugin: ActivityPlugin = {
  slug: "money-shopping",
  activityType: "MONEY_SHOPPING",
  title: "Money & Shopping",
  description: "Count Malaysian Ringgit coins and notes to pay for classroom items.",
  defaultPoints: 10,
  preloadAssets: [...MONEY_PRELOAD_ASSETS],
  launch: MoneyShoppingActivity,
  evaluate: evaluateMoneyRound,
};
