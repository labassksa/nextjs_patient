/* Women's health program pricing. Display-only constants; real bundle prices come
   from GET /bundles (type === "womensHealth"). Keep these in sync with the backend row. */

export const BUNDLE_TYPE = "womensHealth";
export const CONSULTATION_TYPE = "womensHealth";

export const PROGRAM_MONTHS = 6;
export const PROGRAM_PRICE = 1699;
export const PROGRAM_CONSULTATIONS = 6; // one consultation per month
export const PROGRAM_INTERVAL_DAYS = 180;
export const PROGRAM_MONTHLY_EQUIV = Math.round(PROGRAM_PRICE / PROGRAM_MONTHS); // ≈ 283

export const SINGLE_PRICE = 450;
export const SINGLE_MINUTES = 30;
export const FOLLOWUP_MINUTES = 15;
export const UPGRADE_WINDOW_DAYS = 14;
export const UPGRADE_REMAINDER = PROGRAM_PRICE - SINGLE_PRICE; // 1249

export type PlanKey = "program" | "single";

export const ar = (n: number) => n.toLocaleString("ar-SA");
export const arPrice = (n: number) => n.toLocaleString("ar-SA", { useGrouping: false });
