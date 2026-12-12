/* A scheduled-consultation hold (POST /appointments, PENDING until paid) made by one of
   the booking flows. The payment calls send its id as `appointmentId` so the MyFatoorah
   webhook can confirm the slot. One key per flow so the flows never clobber each other. */

export const APPOINTMENT_HOLD_KEYS = {
  womensHealth: "womensHealthAppointmentId",
  sexualHealth: "sexualHealthAppointmentId",
} as const;

export type AppointmentHoldFlow = keyof typeof APPOINTMENT_HOLD_KEYS;

/** The held appointment id, if any flow left one behind. */
export function heldAppointmentId(): number | null {
  try {
    for (const key of Object.values(APPOINTMENT_HOLD_KEYS)) {
      const raw = localStorage.getItem(key);
      if (raw && Number(raw) > 0) return Number(raw);
    }
  } catch { /* storage unavailable */ }
  return null;
}

/** `{ appointmentId }` to spread into a payment body, or `{}` when there is no hold. */
export function heldAppointmentPayload(): { appointmentId?: number } {
  const id = heldAppointmentId();
  return id ? { appointmentId: id } : {};
}

export function rememberAppointmentHold(flow: AppointmentHoldFlow, id: number | string): void {
  try { localStorage.setItem(APPOINTMENT_HOLD_KEYS[flow], String(id)); } catch { /* ignore */ }
}

export function forgetAppointmentHold(flow: AppointmentHoldFlow): void {
  try { localStorage.removeItem(APPOINTMENT_HOLD_KEYS[flow]); } catch { /* ignore */ }
}

export function clearAppointmentHolds(): void {
  try { for (const key of Object.values(APPOINTMENT_HOLD_KEYS)) localStorage.removeItem(key); } catch { /* ignore */ }
}
