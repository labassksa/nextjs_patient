/* Which consultation a patient's own package creates, and where the patient goes next.
   Erasable TypeScript only: tests import this file directly with node --test. */

const BUNDLE_CONSULTATION_TYPE: Record<string, string> = {
  gpConsultations: "quick",
  specialistConsultations: "specialist",
  vitamins: "vitamins",
  obesityProgram: "obesity",
  sexualHealth: "sexualHealth",
  womensHealth: "womensHealth",
};

/** Packages whose visits are booked on the program doctor's calendar. */
const SCHEDULED_BUNDLES = new Set(["womensHealth"]);

export function bundleConsultationType(bundleType: string): string {
  return BUNDLE_CONSULTATION_TYPE[bundleType] ?? "quick";
}

export function isScheduledBundle(bundleType: string): boolean {
  return SCHEDULED_BUNDLES.has(bundleType);
}

/** Scheduled programs pick a slot first (follow-up visits get the short slots); the others
    go straight to the patient details step, as before. */
export function nextStepAfterBundleConsultation(bundleType: string, consultationId: number, visitsUsed: number): string {
  if (isScheduledBundle(bundleType)) {
    return `/mySubscriptions/book?bundleType=${encodeURIComponent(bundleType)}&consultationId=${consultationId}&followUp=${visitsUsed > 0 ? 1 : 0}`;
  }
  return `/completeInfo?consultationId=${consultationId}`;
}
