"use client";

/* Women's health binding of the shared picker (src/components/booking/AppointmentPicker):
   Dr. Sara's booking profile, feminine copy. Kept so the flow's imports stay unchanged. */

import SharedAppointmentPicker, { SLOT_MINUTES, type PickerCopy } from "@/components/booking/AppointmentPicker";

export { CLINIC_TZ, SLOT_MINUTES, buildDays, formatSlot, formatSlotTime, dayLabel } from "@/components/booking/AppointmentPicker";
export type { Slot, Day } from "@/components/booking/AppointmentPicker";
export { fetchSlots as fetchSlotsFor } from "@/components/booking/AppointmentPicker";

export const DOCTOR_KEY = "womensHealth";

export default function AppointmentPicker({
  value,
  onChange,
  durationMin = SLOT_MINUTES,
  providerLabel = "د. سارة الشهري",
  copy = "f",
}: {
  value: string | null;
  onChange: (iso: string | null) => void;
  durationMin?: number;
  providerLabel?: string;
  copy?: PickerCopy;
}) {
  return <SharedAppointmentPicker doctorKey={DOCTOR_KEY} value={value} onChange={onChange} durationMin={durationMin} providerLabel={providerLabel} copy={copy} />;
}
