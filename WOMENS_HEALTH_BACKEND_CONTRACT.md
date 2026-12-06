# Women's Health Program (Dr. Sara AlShehri) — Backend Contract

Frontend: `labass_patient/src/app/womensHealth/*`. This document lists what the API must provide for the program to work end to end. Everything below that is marked **required** blocks a real purchase; the rest can follow.

## 1. Bundle row (required)

Create one individual bundle so the program appears and can be bought through the existing `GET /bundles` → `POST /execute-subscription-payment` flow.

| Field | Value |
|---|---|
| `type` | `womensHealth` |
| `whoSubscribes` | `individual` |
| `name` | `برنامج صحة المرأة · ٦ أشهر` |
| `price` | `1699` (SAR, launch price) |
| `intervalDays` | `180` |
| `consultationCount` | `6` |
| `recurringType` | `Custom` |
| `isActive` | `true` |

The frontend picks the active `womensHealth` bundle with `intervalDays === 180`, falling back to the first active one. Until the row exists, the subscribe page shows a warning at the payment step and offers the single consultation instead.

Validity: a program is valid for one extra month after its duration (6-month program valid 7 months), per the clinic proposal.

## 2. Consultation type (required)

Accept `consultationType: "womensHealth"` on:

- `POST /execute-payment` (single consultation, price `450`). Add `womensHealth` to the server-side price table.
- `POST /patient/consultations/create-from-bundle` with `bundleType: "womensHealth"`, `consultationType: "womensHealth"` (patient starts each monthly consultation from `/mySubscriptions`).

Route these consultations to Dr. Sara's doctor account (specialty: reproductive endocrinology / women's health).

## 3. Survey storage

### Program purchase
`POST /execute-subscription-payment` already receives `surveyAnswers: { question: string; answer: string }[]`. Persist it against the subscription and the first consultation exactly as done for `obesityProgram`. Notable rows:

- `Program`, `Track` (one of: `انقطاع الطمث وما حوله`, `تكيّس المبايض`, `صحة المرأة والاضطرابات الهرمونية`)
- `Clinical alerts` — comma-separated Arabic flags (tumor history, clots, postmenopausal bleeding, rapid androgen symptoms, voice change, amenorrhea with headache/visual change or galactorrhea, possible pregnancy). Show these at the top of the doctor summary.
- `Preferred first appointment (Asia/Riyadh)` — human-readable slot.
- `MRS total (0–44)`, `MRS somatic (0–16)`, `MRS psychological (0–16)`, `MRS urogenital (0–12)`, `MRS items (0–4)` — present only on the menopause track. Store the numeric totals so the progress chart can be drawn across visits.

### Single consultation
After `POST /execute-payment` succeeds, the frontend calls:

```
POST /consultations/{consultationId}/womens-health-survey
Authorization: Bearer <patient token>
{
  "survey": [ { "question": "...", "answer": "..." }, ... ],
  "appointment": "2026-12-09T10:30:00+03:00" | null
}
```

Mirror `POST /consultations/{id}/obesity-survey`. The call is best-effort on the client (errors are logged, flow continues), so the endpoint should be idempotent.

## 4. Appointment + WhatsApp notifications (required for the booking promise)

The frontend collects a preferred slot (`localStorage.womensHealthAppointment`, ISO with `+03:00`) and includes it in the survey payload. On successful payment (subscription or single):

1. Create the appointment on the consultation (`scheduledAt`, `durationMin: 30`, `timezone: Asia/Riyadh`).
2. Send WhatsApp messages through the existing WhatsApp device integration:
   - **Patient**: confirmation with date/time, doctor name, link to `/chat/{consultationId}`, and a note that the 24-hour reminder will include any incomplete optional sections.
   - **Doctor (Dr. Sara)**: new booking with patient name, track, slot, the clinical alerts line, and a link to the consultation in the doctor app.
3. Schedule a reminder 24 hours before the slot to both parties.
4. On reschedule or cancellation, notify both.

Suggested endpoint, also usable by the frontend later for a true availability check:

```
GET  /womens-health/availability?date=YYYY-MM-DD   → { "slots": [ { "startAt": "2026-12-09T07:30:00.000Z" } ] }
POST /womens-health/appointments                    → { consultationId, startAt }  (idempotent per consultation)
```

Current client-side slot generation (replace with the real availability when the endpoint exists): Saturday–Thursday, 10:00–13:00 and 16:00–21:00 Riyadh time, 30-minute steps, 24-hour minimum lead, 14 days ahead, Friday closed. Constants live in `labass_patient/src/app/womensHealth/_components/AppointmentPicker.tsx`.

## 5. Upgrade credit (single → program within 14 days)

If a patient who paid a `womensHealth` single consultation (450) buys the `womensHealth` bundle within 14 days, charge `1699 − 450 = 1249`. Options: a server-issued promo code sent in the post-visit report, or a `discountedPrice` override on `execute-subscription-payment` validated server-side. The landing page already states this rule.

## 6. Doctor-side deliverables (from the clinic proposal, not blocking)

- One-page pre-visit summary: alerts on top, MRS totals and domains, top 3 symptoms, then sections.
- Report template auto-filled from survey + score; doctor writes only the plan.
- Follow-up mini-survey (MRS re-score) sent before each follow-up; chart across visits visible to doctor and patient.
- Written lab-result review inside programs only; reply within 2–3 working days.

## 7. Admin dashboard

`womensHealth` is now selectable in the individual-bundles form (`/dashboard/individual-bundles`). The form sends the display label as `type`; use the machine key `womensHealth` exactly when creating the row (see `src/utils/bundleType.ts`).
