"use client";

import { useMemo, useState } from "react";
import s from "../flow.module.css";

/* Day strip + time-slot chips, same shape as the Rakha booking wizard, in the
   Labass theme. Slots are generated client-side from the clinic hours below
   until the backend exposes availability (see WOMENS_HEALTH_BACKEND_CONTRACT.md). */

export const CLINIC_TZ = "Asia/Riyadh";
const DAYS_AHEAD = 14;
const MIN_LEAD_HOURS = 24;
const SLOT_MIN = 30;
const CLOSED_DOW = [5]; // Friday
const HOURS: [number, number][] = [
  [10, 13], // morning block
  [16, 21], // evening block
];

export interface Slot { iso: string; min: number }
export interface Day { date: string; dow: number; closed: boolean; d: Date }

const ymd = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: CLINIC_TZ }).format(d);
const dowOf = (date: string) => new Date(`${date}T12:00:00Z`).getUTCDay();

/** Build an ISO string for a wall-clock time in Riyadh (UTC+3, no DST). */
const riyadhIso = (date: string, min: number) => {
  const h = Math.floor(min / 60), m = min % 60;
  return `${date}T${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:00+03:00`;
};

export const buildDays = (now = new Date()): Day[] => {
  const out: Day[] = [];
  for (let i = 1; i <= DAYS_AHEAD; i++) {
    const d = new Date(now.getTime() + i * 86400000);
    const date = ymd(d);
    const dow = dowOf(date);
    out.push({ date, dow, closed: CLOSED_DOW.includes(dow), d: new Date(`${date}T12:00:00+03:00`) });
  }
  return out;
};

export const buildSlots = (date: string, now = new Date()): Slot[] => {
  if (CLOSED_DOW.includes(dowOf(date))) return [];
  const lead = now.getTime() + MIN_LEAD_HOURS * 3600000;
  const out: Slot[] = [];
  for (const [from, to] of HOURS) {
    for (let min = from * 60; min < to * 60; min += SLOT_MIN) {
      const iso = riyadhIso(date, min);
      if (new Date(iso).getTime() < lead) continue;
      out.push({ iso, min });
    }
  }
  return out;
};

const fmtWeekday = new Intl.DateTimeFormat("ar-SA-u-ca-gregory", { weekday: "short", timeZone: CLINIC_TZ });
const fmtDay = new Intl.DateTimeFormat("ar-SA-u-ca-gregory", { day: "numeric", timeZone: CLINIC_TZ });
const fmtMonth = new Intl.DateTimeFormat("ar-SA-u-ca-gregory", { month: "long", timeZone: CLINIC_TZ });
const fmtLong = new Intl.DateTimeFormat("ar-SA-u-ca-gregory", { weekday: "long", day: "numeric", month: "long", timeZone: CLINIC_TZ });
const fmtTime = new Intl.DateTimeFormat("ar-SA-u-ca-gregory-nu-latn", { hour: "numeric", minute: "2-digit", timeZone: CLINIC_TZ });

export const formatSlot = (iso: string) => `${fmtLong.format(new Date(iso))} · ${fmtTime.format(new Date(iso))}`;

export default function AppointmentPicker({
  value,
  onChange,
  compact = false,
}: {
  value: string | null;
  onChange: (iso: string | null) => void;
  compact?: boolean;
}) {
  const days = useMemo(() => buildDays(), []);
  const firstOpen = days.find((d) => !d.closed)?.date ?? days[0].date;
  const selectedDate = value ? ymd(new Date(value)) : null;
  const [pickedDate, setPickedDate] = useState<string | null>(null);
  const activeDate =
    (pickedDate && days.some((d) => d.date === pickedDate) ? pickedDate : null) ??
    (selectedDate && days.some((d) => d.date === selectedDate) ? selectedDate : firstOpen);
  const slots = useMemo(() => buildSlots(activeDate), [activeDate]);
  const day = days.find((d) => d.date === activeDate)!;

  const grouped = useMemo(() => {
    const g: { key: string; label: string; items: Slot[] }[] = [
      { key: "morning", label: "صباحاً", items: [] },
      { key: "afternoon", label: "ظهراً", items: [] },
      { key: "evening", label: "مساءً", items: [] },
    ];
    for (const sl of slots) {
      const h = Math.floor(sl.min / 60);
      (h < 12 ? g[0] : h < 17 ? g[1] : g[2]).items.push(sl);
    }
    return g.filter((x) => x.items.length);
  }, [slots]);

  return (
    <div className={`${s.cal} ${compact ? s.calCompact : ""}`}>
      <div className={s.calMonth}>{fmtMonth.format(day.d)}</div>
      <div className={s.calDays} role="listbox" aria-label="اختاري اليوم">
        {days.map((d) => {
          const on = d.date === activeDate;
          return (
            <button
              key={d.date}
              type="button"
              role="option"
              aria-selected={on}
              className={`${s.calDay} ${on ? s.calDayOn : ""} ${d.closed ? s.calDayClosed : ""}`}
              onClick={() => {
                setPickedDate(d.date);
                if (value && ymd(new Date(value)) !== d.date) onChange(null);
              }}
              title={d.closed ? "مغلق" : undefined}
            >
              <span className={s.calWd}>{fmtWeekday.format(d.d)}</span>
              <span className={s.calNum}>{fmtDay.format(d.d)}</span>
              {d.closed && <span className={s.calClosedTag}>مغلق</span>}
            </button>
          );
        })}
      </div>

      <div className={s.calSlots}>
        {day.closed ? (
          <div className={s.calEmpty}>
            <b>العيادة مغلقة يوم الجمعة</b>
            <span>اختاري يوماً آخر من القائمة.</span>
          </div>
        ) : slots.length === 0 ? (
          <div className={s.calEmpty}>
            <b>لا توجد مواعيد متاحة في هذا اليوم</b>
            <span>جرّبي يوماً آخر.</span>
          </div>
        ) : (
          grouped.map((g) => (
            <div key={g.key} className={s.calGroup}>
              <div className={s.calGroupLbl}>{g.label}</div>
              <div className={s.calGrid}>
                {g.items.map((sl) => {
                  const on = value === sl.iso;
                  return (
                    <button key={sl.iso} type="button" dir="ltr" aria-pressed={on} className={`${s.calSlot} ${on ? s.calSlotOn : ""}`} onClick={() => onChange(sl.iso)}>
                      {fmtTime.format(new Date(sl.iso))}
                    </button>
                  );
                })}
              </div>
            </div>
          ))
        )}
      </div>

      {value && (
        <div className={s.calPicked}>
          <span className={s.calPickedDot} />
          موعدك: <b>{formatSlot(value)}</b> بتوقيت الرياض
        </div>
      )}
    </div>
  );
}
