import type { Balance } from './schema';

export const balance: Balance = {
  clickBase: 1,
  clickQpsShare: 0.05,
  failCostFraction: 0.4,
  failStreakBonus: 0.1,
  minChance: 0.05,
  offlineCapMs: 12 * 60 * 60 * 1000,
  offlinePopupMinMs: 60 * 1000,
  logLimit: 50,
};
