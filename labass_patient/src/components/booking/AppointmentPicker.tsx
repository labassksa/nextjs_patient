"use client";

import { useEffect, useMemo, useState } from "react";
import s from "./AppointmentPicker.module.css";

/* Clone of the Rakha booking wizard's "Select time" step (tarakhi
   src/components/marketplace/booking-wizard.tsx, step 3) in the Labass theme:
   horizontal day strip starting today, meta line with opening hours,
   Morning / Afternoon / Evening slot groups, dark fill for the selection,
   dashed empty states.

   Shared by the women's health flow (doctorKey "womensHealth") and the sexual
   health flow (doctorKey "sexualHealth"). Availability comes from
   GET /appointments/availability; the local launch schedule is the fallback
   while a booking profile is not deployed for that key. */

export const CLINIC_TZ = "Asia/Riyadh";
export const SLOT_MINUTES = 30;
const DAYS_AHEAD = 21;
const MIN_LEAD_HOURS = 24;
const CLOSED_DOW = [5]; // Friday
const HOURS: [number, number][] = [
  [10, 13],
  [16, 21],
];
const OPEN_MIN = HOURS[0][0] * 60;
const CLOSE_MIN = HOURS[HOURS.length - 1][1] * 60;

export interface Slot { startAt: string; min: number }
export interface Day { date: string; dow: number; closed: boolean; d: Date; isToday: boolean; isTomorrow: boolean }

/** Arabic copy differs by the patient's grammatical gender: "f" (women's health) or "m" (sexual health). */
export type PickerCopy = "f" | "m";
const COPY = {
  f: { pickDay: "اختاري اليوم", closedHint: "اختاري يوماً آخر من القائمة أعلاه.", noneHint: "جرّبي يوماً آخر." },
  m: { pickDay: "اختر اليوم", closedHint: "اختر يوماً آخر من القائمة أعلاه.", noneHint: "جرّب يوماً آخر." },
} as const;

const ymd = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: CLINIC_TZ }).format(d);
const dowOf = (date: string) => new Date(`${date}T12:00:00Z`).getUTCDay();
const riyadhIso = (date: string, min: number) =>
  `${date}T${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}:00+03:00`;

export const buildDays = (now = new Date()): Day[] => {
  const out: Day[] = [];
  for (let i = 0; i < DAYS_AHEAD; i++) {
    const date = ymd(new Date(now.getTime() + i * 86400000));
    const dow = dowOf(date);
    out.push({ date, dow, closed: CLOSED_DOW.includes(dow), d: new Date(`${date}T12:00:00+03:00`), isToday: i === 0, isTomorrow: i === 1 });
  }
  return out;
};

const generateSlots = (date: string, now = new Date()): Slot[] => {
  if (CLOSED_DOW.includes(dowOf(date))) return [];
  const lead = now.getTime() + MIN_LEAD_HOURS * 3600000;
  const out: Slot[] = [];
  for (const [from, to] of HOURS) {
    for (let min = from * 60; min < to * 60; min += SLOT_MINUTES) {
      const startAt = riyadhIso(date, min);
      if (new Date(startAt).getTime() < lead) continue;
      out.push({ startAt, min });
    }
  }
  return out;
};

/** Backend availability (port of Rakha's GET /api/availability). Falls back to the
    local schedule above when the endpoint (or the booking profile) is not deployed yet. */
export const fetchSlots = async (doctorKey: string, date: string, followUp = false): Promise<Slot[]> => {
  const api = process.env.NEXT_PUBLIC_API_URL;
  if (api) {
    try {
      const r = await fetch(`${api}/appointments/availability?doctorKey=${encodeURIComponent(doctorKey)}&date=${date}${followUp ? "&followUp=1" : ""}`, { cache: "no-store" });
      if (r.ok) {
        const j = (await r.json()) as { slots?: { startAt: string }[] };
        if (Array.isArray(j.slots)) {
          return j.slots.map((x) => {
            const d = new Date(x.startAt);
            const parts = new Intl.DateTimeFormat("en-GB", { timeZone: CLINIC_TZ, hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(d);
            const h = Number(parts.find((p) => p.type === "hour")?.value ?? 0) % 24;
            const m = Number(parts.find((p) => p.type === "minute")?.value ?? 0);
            return { startAt: d.toISOString(), min: h * 60 + m };
          });
        }
      }
    } catch { /* fall through to the local schedule */ }
  }
  return new Promise((resolve) => setTimeout(() => resolve(generateSlots(date)), 150));
};

const AR = "ar-SA-u-ca-gregory";
const fmtWeekday = new Intl.DateTimeFormat(AR, { weekday: "short", timeZone: CLINIC_TZ });
const fmtDayNum = new Intl.DateTimeFormat(AR, { day: "numeric", timeZone: CLINIC_TZ });
const fmtShort = new Intl.DateTimeFormat(AR, { day: "numeric", month: "short", timeZone: CLINIC_TZ });
const fmtLong = new Intl.DateTimeFormat(AR, { weekday: "long", day: "numeric", month: "long", timeZone: CLINIC_TZ });
const fmtTime = new Intl.DateTimeFormat(`${AR}-nu-latn`, { hour: "numeric", minute: "2-digit", timeZone: CLINIC_TZ });
const clock = (min: number) => fmtTime.format(new Date(Date.UTC(2000, 0, 1, Math.floor(min / 60) - 3, min % 60)));

export const formatSlot = (iso: string) => `${fmtLong.format(new Date(iso))} · ${fmtTime.format(new Date(iso))}`;
export const formatSlotTime = (iso: string) => fmtTime.format(new Date(iso));
export const dayLabel = (d: Day) => (d.isToday ? "اليوم" : d.isTomorrow ? "غداً" : fmtShort.format(d.d));

export default function AppointmentPicker({
  doctorKey,
  value,
  onChange,
  durationMin = SLOT_MINUTES,
  providerLabel,
  copy = "f",
  followUp = false,
}: {
  doctorKey: string;
  value: string | null;
  onChange: (iso: string | null) => void;
  durationMin?: number;
  providerLabel: string;
  copy?: PickerCopy;
  /** Follow-up visit: the backend offers the shorter follow-up slots. */
  followUp?: boolean;
}) {
  const t = COPY[copy];
  const days = useMemo(() => buildDays(), []);
  const initial = (value && days.find((d) => d.date === ymd(new Date(value)))?.date) ?? days.find((d) => !d.closed && generateSlots(d.date).length)?.date ?? days[0].date;
  const [date, setDate] = useState<string>(initial);
  const [slots, setSlots] = useState<Slot[] | null>(null); // null === loading
  const day = days.find((d) => d.date === date) ?? days[0];

  useEffect(() => {
    let cancelled = false;
    setSlots(null);
    fetchSlots(doctorKey, date, followUp).then((list) => { if (!cancelled) setSlots(list); }).catch(() => { if (!cancelled) setSlots([]); });
    return () => { cancelled = true; };
  }, [doctorKey, date, followUp]);

  const grouped = useMemo(() => {
    const g = { morning: [] as Slot[], afternoon: [] as Slot[], evening: [] as Slot[] };
    for (const sl of slots ?? []) {
      const h = Math.floor(sl.min / 60);
      (h < 12 ? g.morning : h < 17 ? g.afternoon : g.evening).push(sl);
    }
    return g;
  }, [slots]);
  const groupLabel = { morning: "صباحاً", afternoon: "ظهراً", evening: "مساءً" } as const;

  const chooseDate = (d: string) => {
    if (d === date) return;
    setDate(d);
    if (value) onChange(null);
  };

  return (
    <div className={s.rk}>
      <div className={s.rkDays} role="listbox" aria-label={t.pickDay}>
        {days.map((d) => {
          const on = d.date === date;
          return (
            <button
              key={d.date}
              type="button"
              role="option"
              aria-selected={on}
              className={`${s.rkDay} ${on ? s.rkDayOn : ""} ${d.closed ? s.rkDayClosed : ""}`}
              onClick={() => chooseDate(d.date)}
              title={d.closed ? "مغلق" : undefined}
            >
              <span className={s.rkWd}>{fmtWeekday.format(d.d)}</span>
              <span className={`${s.rkNum} ${d.closed && !on ? s.rkStrike : ""}`}>{fmtDayNum.format(d.d)}</span>
              {d.closed && <span className={s.rkClosedTag}>مغلق</span>}
            </button>
          );
        })}
      </div>

      <p className={s.rkMeta}>
        {dayLabel(day)} · {providerLabel} · {durationMin.toLocaleString("ar-SA")} دقيقة ·{" "}
        <span className={day.closed ? s.rkMetaClosed : s.rkMetaOpen} dir="auto">
          {day.closed ? "مغلق" : <>مفتوح <span dir="ltr">{clock(OPEN_MIN)} – {clock(CLOSE_MIN)}</span></>}
        </span>
      </p>

      <div className={s.rkBody}>
        {slots === null ? (
          <div className={s.rkLoading}><span className={s.rkSpin} /> جاري التحقق من المواعيد…</div>
        ) : day.closed ? (
          <div className={s.rkEmpty}>
            <b>{dayLabel(day)}: العيادة مغلقة</b>
            <span>{t.closedHint}</span>
          </div>
        ) : slots.length === 0 ? (
          <div className={s.rkEmpty}>
            <b>لا توجد مواعيد متاحة {dayLabel(day)}</b>
            <span>{t.noneHint}</span>
          </div>
        ) : (
          <div className={s.rkGroups}>
            {(Object.keys(grouped) as (keyof typeof grouped)[]).map((k) =>
              grouped[k].length ? (
                <div key={k}>
                  <h3 className={s.rkGroupTtl}>{groupLabel[k]}</h3>
                  <div className={s.rkGrid}>
                    {grouped[k].map((sl) => {
                      const on = value === sl.startAt;
                      return (
                        <button key={sl.startAt} type="button" dir="ltr" aria-pressed={on} className={`${s.rkSlot} ${on ? s.rkSlotOn : ""}`} onClick={() => onChange(sl.startAt)}>
                          {fmtTime.format(new Date(sl.startAt))}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : null,
            )}
          </div>
        )}
      </div>
    </div>
  );
}
