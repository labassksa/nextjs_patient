# Women's Health MVP: Patient Web, Lab Portal and Admin Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give laboratories a phone-friendly "lab orders" section in the org portal to see their orders and upload results; let web patients see packages, coverage, home collection and download results; let admins see result files and each lab's price list.

**Architecture:** Next.js 14 app router, client components with `axios` + `localStorage.labass_token` (org portal / patient pages) and TanStack Query + `apiClient` (admin dashboard), following each area's existing pattern. Pure helpers live in `src/utils/labOrders.ts` and are tested with `node --test` (Node 22 strips TypeScript types; erasable syntax only — no enums, no parameter properties).

**Tech Stack:** Next.js 14, React, TypeScript, Tailwind, axios, TanStack Query (admin), shadcn/ui (admin), MUI icons (org portal), `node:test`.

**Spec:** `../../backend/docs/superpowers/specs/2026-12-30-womens-health-mvp-design.md` section 7. Backend contract actually shipped: `../../backend/docs/client-contracts/b2c-package-and-single-visit.md` section 11 — endpoint shapes below are copied from it.

## Global Constraints

- Branch `feat/womens-health-mvp` from `develop` (repo root `nextjs_patient`, app in `labass_patient/`). Commit after every task. Never commit `.DS_Store` or `labass_patient/.impeccable/`.
- Lab portal and patient pages: Arabic, RTL (`dir="rtl"`), phone-first (works at 360 px width, no horizontal scroll). Admin dashboard: English, existing shadcn components.
- Result files are fetched with the bearer token as a blob and opened via `URL.createObjectURL`; never a public URL; revoke the object URL after opening.
- Upload rules (mirror backend): `application/pdf`, `image/jpeg`, `image/png`; 1 byte to 10 485 760 bytes each; 1–5 files per upload. Validate client-side before sending; still show the server's `message` on 4xx.
- Endpoints (base `process.env.NEXT_PUBLIC_API_URL`, `Authorization: Bearer <token>`):
  - Lab portal: `GET /lab/lab-orders?status=&q=&page=&limit=` → `{ success, data: { orders: LabView[], total, page, limit, totalPages } }`; `GET /lab/lab-orders/summary` → `{ success, data: { awaitingResults, resultsReady } }`; `GET /lab/lab-orders/:id` → `{ success, data: LabView }`; `POST /lab/lab-orders/:id/results` multipart field `files` → 201 `{ success, data: ResultMeta[] }`; `DELETE /lab/lab-orders/:id/results/:resultId` → `{ success: true }`. Non-lab users get 403 `NOT_A_LAB`.
  - `LabView` = `{ id, status, createdAt, sentToLabAt, resultsReadyAt, program, homeCollection, doctorName, patient: { name, phoneNumber, nationalId, gender, dateOfBirth }, items: [{ testName, code, isService, sendOut, panel: { id, nameAr, name } | null }], labAmount, results: ResultMeta[] }`
  - `ResultMeta` = `{ id, fileName, contentType, sizeBytes, uploadedAt }`
  - Patient: `GET /lab-orders/mine`, `GET /lab-orders/:id` → patient view `{ id, status, createdAt, program, consultationId, subscriptionId, notes, patientAmount, patientPayment, patientPaidAt, coveredByProgram, homeCollection, homeCollectionAvailable, sentToLabAt, resultsReadyAt, doctorName, lab: { id, name, city, phoneNumber } | null, items: [{ labTestId, testName, code, price, isService, panel }], results: ResultMeta[] }`; `POST /lab-orders/:id/home-collection` `{ enabled: boolean }` → `{ success, data: <patient view> }` (409 `ORDER_NOT_AWAITING_PAYMENT`, 409 `PAYMENT_IN_PROGRESS`, 400 `HOME_COLLECTION_UNAVAILABLE`); `GET /lab-orders/:id/results/:resultId` → bytes.
  - Admin: `GET /lab-orders/:id` (admin) → full entity plus `results: ResultMeta[]`; `POST /admin/lab-orders/:id/results` multipart `files`; `DELETE /admin/lab-orders/:id/results/:resultId`; `GET /lab-orders/labs` → `[{ id, name, city, phoneNumber, hasHomeCollection }]`; `GET /labs/:labId/panels` → `[{ id, name, nameAr, program, total, available, tests: [{ labTestId, testName, nameAr, code, patientPrice, sendOut }] }]`; `GET /labs/:labId/catalog?q=&limit=` → `[{ labTestId, testName, nameAr, code, patientPrice, sendOut, TAT, sample }]`.
- Status labels (Arabic): `awaiting_payment` بانتظار الدفع · `paid` مدفوع · `sent_to_lab` جديد – بانتظار النتائج (lab portal) / أُرسل إلى المختبر (patient) · `results_ready` النتائج جاهزة · `completed` مكتمل · `cancelled` ملغي.
- Verification per task: `npm run lint` and the relevant `node --test` file; `npm run build` in Task 7 (and whenever a task touches many files). Run from `labass_patient/`.

## Review Focus

- **Non-lab org users** (pharmacy, school): the org portal must look and behave exactly as before — no lab tab, same default view. Task 3.
- **Upload of an oversized or wrong-type file**: rejected before any request with a clear Arabic message; valid files in the same pick are not silently dropped. Tasks 1 and 3.
- **Older order JSON without the new fields** on the patient page: renders as before. Task 4.
- **Download failure**: Arabic error, the list stays usable, no stuck spinner. Tasks 3, 4, 6.
- **Lab deletes its only result**: the order returns to "awaiting results" in the list after refresh. Task 3.

---

## File Structure

| File | Responsibility |
|---|---|
| `src/utils/labOrders.ts` | Pure helpers: status labels, grouping by package, upload validation, money format, file size text |
| `tests/lab-orders.test.mjs` | Unit tests for the helpers |
| `src/utils/labResultDownload.ts` | Fetch a result file as a blob with the token and open it |
| `src/app/orgPortal/_controllers/labPortal.ts` | Lab portal API calls |
| `src/app/orgPortal/_components/labOrders/LabOrdersView.tsx`, `LabOrderCard.tsx`, `LabOrderDetail.tsx`, `ResultUpload.tsx` | Lab portal UI |
| `src/app/orgPortal/page.tsx`, `_components/bottomNavBar.tsx` (modify) | `labOrders` view for laboratory orgs |
| `src/app/labOrders/page.tsx` (modify) | Patient: grouping, coverage, lab phone, home collection, results |
| `src/components/labOrders/PendingLabOrdersBanner.tsx`, `src/app/landing/page.tsx` (modify) | Pending payment banner |
| `src/features/dashboard/...` (modify/create) | Admin results and price list |

---

### Task 1: Pure lab-order helpers

**Files:**
- Create: `src/utils/labOrders.ts`, `tests/lab-orders.test.mjs`
- Modify: `package.json` (script `test:lab-orders`)

**Interfaces:**
- Produces (all exported from `src/utils/labOrders.ts`):
  - `type LabOrderStatus = "awaiting_payment" | "paid" | "sent_to_lab" | "results_ready" | "completed" | "cancelled"`
  - `statusLabelAr(status: string, audience: "lab" | "patient"): string`
  - `interface LabItemLike { testName: string; code?: string | null; isService?: boolean; panel?: { id: number; nameAr: string; name?: string } | null }`
  - `groupItemsByPanel<T extends LabItemLike>(items: T[]): { panel: { id: number; nameAr: string } | null; items: T[] }[]` — packages first (first-seen order), then singles; service items excluded.
  - `serviceItems<T extends LabItemLike>(items: T[]): T[]`
  - `RESULT_MAX_BYTES = 10485760`, `RESULT_MAX_FILES = 5`, `RESULT_TYPES = ["application/pdf", "image/jpeg", "image/png"]`
  - `validateResultFiles(files: { name: string; type: string; size: number }[]): { ok: boolean; error: string | null }` — Arabic messages: none picked `اختر ملف النتائج`; more than 5 `يمكن رفع ٥ ملفات كحد أقصى في المرة الواحدة`; wrong type `نوع الملف غير مدعوم: <name>. المسموح: PDF أو JPG أو PNG`; size `حجم الملف <name> يجب أن يكون أقل من ١٠ ميجابايت`.
  - `formatSar(value: number | string | null | undefined): string` — `"39 ريال"`, `"10.5 ريال"`, null → `"—"`.
  - `fileSizeText(bytes: number): string` — `"512 ب"`, `"20 ك.ب"`, `"1.5 م.ب"`.

- [ ] **Step 1: Create the branch**

```bash
cd /Users/mostafayassin/Projects/labass/nextjs_patient
git checkout develop && git pull --ff-only && git checkout -b feat/womens-health-mvp
```

- [ ] **Step 2: Write the failing tests**

`labass_patient/tests/lab-orders.test.mjs`:

```js
import test from "node:test";
import assert from "node:assert/strict";
import {
  statusLabelAr, groupItemsByPanel, serviceItems, validateResultFiles, formatSar, fileSizeText, RESULT_MAX_BYTES,
} from "../src/utils/labOrders.ts";

test("status labels differ for lab and patient on sent_to_lab", () => {
  assert.equal(statusLabelAr("sent_to_lab", "lab"), "جديد – بانتظار النتائج");
  assert.equal(statusLabelAr("sent_to_lab", "patient"), "أُرسل إلى المختبر");
  assert.equal(statusLabelAr("results_ready", "lab"), "النتائج جاهزة");
  assert.equal(statusLabelAr("weird", "patient"), "weird");
});

test("items group by package first, singles last, services excluded", () => {
  const p = { id: 3, nameAr: "باقة اضطرابات الدورة الشهرية" };
  const items = [
    { testName: "TSH", panel: p },
    { testName: "SHBG", panel: null },
    { testName: "LH", panel: p },
    { testName: "Home sample collection", code: "HOME_COLLECTION", isService: true, panel: null },
  ];
  const groups = groupItemsByPanel(items);
  assert.equal(groups.length, 2);
  assert.equal(groups[0].panel.nameAr, "باقة اضطرابات الدورة الشهرية");
  assert.deepEqual(groups[0].items.map((i) => i.testName), ["TSH", "LH"]);
  assert.equal(groups[1].panel, null);
  assert.deepEqual(groups[1].items.map((i) => i.testName), ["SHBG"]);
  assert.deepEqual(serviceItems(items).map((i) => i.testName), ["Home sample collection"]);
});

test("items without panel info form one singles group", () => {
  const groups = groupItemsByPanel([{ testName: "CBC" }, { testName: "TSH" }]);
  assert.equal(groups.length, 1);
  assert.equal(groups[0].panel, null);
});

test("upload validation", () => {
  const pdf = { name: "r.pdf", type: "application/pdf", size: 1000 };
  assert.deepEqual(validateResultFiles([pdf]), { ok: true, error: null });
  assert.equal(validateResultFiles([]).error, "اختر ملف النتائج");
  assert.equal(validateResultFiles(Array(6).fill(pdf)).error, "يمكن رفع ٥ ملفات كحد أقصى في المرة الواحدة");
  assert.match(validateResultFiles([{ name: "x.gif", type: "image/gif", size: 10 }]).error, /x\.gif/);
  assert.match(validateResultFiles([{ name: "big.pdf", type: "application/pdf", size: RESULT_MAX_BYTES + 1 }]).error, /big\.pdf/);
  assert.equal(validateResultFiles([{ name: "edge.pdf", type: "application/pdf", size: RESULT_MAX_BYTES }]).ok, true);
  assert.equal(validateResultFiles([{ name: "empty.pdf", type: "application/pdf", size: 0 }]).ok, false);
});

test("money and size text", () => {
  assert.equal(formatSar(39), "39 ريال");
  assert.equal(formatSar("10.50"), "10.5 ريال");
  assert.equal(formatSar(null), "—");
  assert.equal(fileSizeText(512), "512 ب");
  assert.equal(fileSizeText(20480), "20 ك.ب");
  assert.equal(fileSizeText(1572864), "1.5 م.ب");
});
```

Add to `labass_patient/package.json` scripts: `"test:lab-orders": "node --test tests/lab-orders.test.mjs"`.

- [ ] **Step 3: Run to verify failure**

Run (from `labass_patient/`): `npm run test:lab-orders`
Expected: FAIL (module not found).

- [ ] **Step 4: Implement**

`labass_patient/src/utils/labOrders.ts`:

```ts
/* Pure helpers for B2C lab orders (patient web, lab portal, admin). Erasable TypeScript only:
   tests import this file directly with node --test. */

export type LabOrderStatus = "awaiting_payment" | "paid" | "sent_to_lab" | "results_ready" | "completed" | "cancelled";

const PATIENT_LABELS: Record<string, string> = {
  awaiting_payment: "بانتظار الدفع",
  paid: "مدفوع",
  sent_to_lab: "أُرسل إلى المختبر",
  results_ready: "النتائج جاهزة",
  completed: "مكتمل",
  cancelled: "ملغي",
};

export function statusLabelAr(status: string, audience: "lab" | "patient"): string {
  if (audience === "lab" && status === "sent_to_lab") return "جديد – بانتظار النتائج";
  return PATIENT_LABELS[status] ?? status;
}

export interface LabItemLike {
  testName: string;
  code?: string | null;
  isService?: boolean;
  panel?: { id: number; nameAr: string; name?: string } | null;
}

export function serviceItems<T extends LabItemLike>(items: T[]): T[] {
  return items.filter((i) => i.isService === true);
}

export function groupItemsByPanel<T extends LabItemLike>(items: T[]): { panel: { id: number; nameAr: string } | null; items: T[] }[] {
  const groups = new Map<number, { panel: { id: number; nameAr: string }; items: T[] }>();
  const singles: T[] = [];
  for (const item of items) {
    if (item.isService) continue;
    const panel = item.panel;
    if (!panel) {
      singles.push(item);
      continue;
    }
    const existing = groups.get(panel.id);
    if (existing) existing.items.push(item);
    else groups.set(panel.id, { panel: { id: panel.id, nameAr: panel.nameAr }, items: [item] });
  }
  return [...groups.values(), ...(singles.length ? [{ panel: null, items: singles }] : [])];
}

export const RESULT_MAX_BYTES = 10 * 1024 * 1024;
export const RESULT_MAX_FILES = 5;
export const RESULT_TYPES: readonly string[] = ["application/pdf", "image/jpeg", "image/png"];

export function validateResultFiles(files: { name: string; type: string; size: number }[]): { ok: boolean; error: string | null } {
  if (!files.length) return { ok: false, error: "اختر ملف النتائج" };
  if (files.length > RESULT_MAX_FILES) return { ok: false, error: "يمكن رفع ٥ ملفات كحد أقصى في المرة الواحدة" };
  for (const f of files) {
    if (!RESULT_TYPES.includes(f.type)) return { ok: false, error: `نوع الملف غير مدعوم: ${f.name}. المسموح: PDF أو JPG أو PNG` };
    if (!(f.size >= 1 && f.size <= RESULT_MAX_BYTES)) return { ok: false, error: `حجم الملف ${f.name} يجب أن يكون أقل من ١٠ ميجابايت` };
  }
  return { ok: true, error: null };
}

export function formatSar(value: number | string | null | undefined): string {
  if (value === null || value === undefined || value === "") return "—";
  const n = Number(value);
  if (!Number.isFinite(n)) return "—";
  return `${Math.round(n * 100) / 100} ريال`;
}

export function fileSizeText(bytes: number): string {
  if (bytes < 1024) return `${bytes} ب`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} ك.ب`;
  return `${Math.round((bytes / (1024 * 1024)) * 10) / 10} م.ب`;
}
```

- [ ] **Step 5: Run the tests and lint**

Run: `npm run test:lab-orders && npm run lint`
Expected: tests PASS; lint has no new errors.

- [ ] **Step 6: Commit**

```bash
git add labass_patient/src/utils/labOrders.ts labass_patient/tests/lab-orders.test.mjs labass_patient/package.json
git commit -m "feat(lab-orders): shared helpers for labels, package grouping and result upload rules"
```

---

### Task 2: Authenticated result download and lab portal API

**Files:**
- Create: `src/utils/labResultDownload.ts`, `src/app/orgPortal/_controllers/labPortal.ts`

**Interfaces:**
- Produces:
  - `openLabResult(url: string, opts?: { token?: string | null; fileName?: string }): Promise<void>` — `fetch` with `Authorization`, throws `Error(<arabic message>)` on non-2xx (`الملف غير موجود` for 404, else `تعذّر تحميل الملف`), opens the blob in a new tab (`window.open(objectUrl, "_blank")`; if blocked, falls back to an `<a download>` click), revokes the object URL after 60 s.
  - In `labPortal.ts` (all read `localStorage.labass_token`, throw `Error(message)` with the server's `message` or an Arabic fallback):
    - `type LabPortalOrder` (the `LabView` shape above), `type ResultMeta`
    - `listLabOrders(params: { status?: string; q?: string; page?: number; limit?: number }): Promise<{ orders: LabPortalOrder[]; total: number; page: number; totalPages: number }>`
    - `getLabSummary(): Promise<{ awaitingResults: number; resultsReady: number }>`
    - `getLabOrder(id: number): Promise<LabPortalOrder>`
    - `uploadLabResults(id: number, files: File[], onProgress?: (percent: number) => void): Promise<ResultMeta[]>` (axios `onUploadProgress`)
    - `deleteLabResult(id: number, resultId: number): Promise<void>`
    - `labResultUrl(orderId: number, resultId: number): string` → `${API}/lab-orders/${orderId}/results/${resultId}`

- [ ] **Step 1: Implement** `src/utils/labResultDownload.ts`:

```ts
/* Opens a private lab result file: fetched with the bearer token, never via a public URL. */
export async function openLabResult(url: string, opts: { token?: string | null; fileName?: string } = {}): Promise<void> {
  const token = opts.token ?? (typeof window !== "undefined" ? localStorage.getItem("labass_token") : null);
  if (!token) throw new Error("يرجى تسجيل الدخول");
  const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
  if (!res.ok) throw new Error(res.status === 404 ? "الملف غير موجود" : "تعذّر تحميل الملف");
  const blob = await res.blob();
  const objectUrl = URL.createObjectURL(blob);
  const win = window.open(objectUrl, "_blank");
  if (!win) {
    const a = document.createElement("a");
    a.href = objectUrl;
    a.download = opts.fileName ?? "result";
    document.body.appendChild(a);
    a.click();
    a.remove();
  }
  setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000);
}
```

- [ ] **Step 2: Implement** `src/app/orgPortal/_controllers/labPortal.ts`:

```ts
import axios from "axios";

const API = process.env.NEXT_PUBLIC_API_URL;

export interface ResultMeta { id: number; fileName: string; contentType: string; sizeBytes: number; uploadedAt: string }
export interface LabPortalItem { testName: string; code: string | null; isService: boolean; sendOut: boolean; panel: { id: number; nameAr: string; name: string } | null }
export interface LabPortalOrder {
  id: number;
  status: string;
  createdAt: string;
  sentToLabAt: string | null;
  resultsReadyAt: string | null;
  program: string | null;
  homeCollection: boolean;
  doctorName: string | null;
  patient: { name: string | null; phoneNumber: string | null; nationalId: string | null; gender: string | null; dateOfBirth: string | null };
  items: LabPortalItem[];
  labAmount: number | null;
  results: ResultMeta[];
}

function auth() {
  const token = localStorage.getItem("labass_token");
  if (!token) throw new Error("يرجى تسجيل الدخول");
  return { Authorization: `Bearer ${token}` };
}

function fail(error: unknown, fallback: string): never {
  const message = axios.isAxiosError(error) ? (error.response?.data as { message?: string } | undefined)?.message : undefined;
  throw new Error(message || fallback);
}

export async function listLabOrders(params: { status?: string; q?: string; page?: number; limit?: number }) {
  try {
    const { data } = await axios.get(`${API}/lab/lab-orders`, { headers: auth(), params });
    return data.data as { orders: LabPortalOrder[]; total: number; page: number; totalPages: number };
  } catch (e) { fail(e, "تعذّر تحميل الطلبات"); }
}

export async function getLabSummary() {
  try {
    const { data } = await axios.get(`${API}/lab/lab-orders/summary`, { headers: auth() });
    return data.data as { awaitingResults: number; resultsReady: number };
  } catch (e) { fail(e, "تعذّر تحميل الملخص"); }
}

export async function getLabOrder(id: number) {
  try {
    const { data } = await axios.get(`${API}/lab/lab-orders/${id}`, { headers: auth() });
    return data.data as LabPortalOrder;
  } catch (e) { fail(e, "تعذّر تحميل الطلب"); }
}

export async function uploadLabResults(id: number, files: File[], onProgress?: (percent: number) => void) {
  const form = new FormData();
  files.forEach((f) => form.append("files", f));
  try {
    const { data } = await axios.post(`${API}/lab/lab-orders/${id}/results`, form, {
      headers: auth(),
      onUploadProgress: (e) => { if (onProgress && e.total) onProgress(Math.round((e.loaded / e.total) * 100)); },
    });
    return data.data as ResultMeta[];
  } catch (e) { fail(e, "تعذّر رفع الملفات"); }
}

export async function deleteLabResult(id: number, resultId: number) {
  try {
    await axios.delete(`${API}/lab/lab-orders/${id}/results/${resultId}`, { headers: auth() });
  } catch (e) { fail(e, "تعذّر حذف الملف"); }
}

export function labResultUrl(orderId: number, resultId: number): string {
  return `${API}/lab-orders/${orderId}/results/${resultId}`;
}
```

- [ ] **Step 3: Verify and commit**

Run: `npm run lint`
Expected: no new errors.

```bash
git add labass_patient/src/utils/labResultDownload.ts labass_patient/src/app/orgPortal/_controllers/labPortal.ts
git commit -m "feat(lab-portal): lab orders API client and token-only result download"
```

---

### Task 3: Org portal lab orders section

**Files:**
- Create: `src/app/orgPortal/_components/labOrders/LabOrdersView.tsx`, `LabOrderCard.tsx`, `LabOrderDetail.tsx`, `ResultUpload.tsx`
- Modify: `src/app/orgPortal/page.tsx`, `src/app/orgPortal/_components/bottomNavBar.tsx`

**Interfaces:**
- Consumes: Task 1 helpers; Task 2 API + `openLabResult`.
- Produces: `currentView` union gains `"labOrders"`; laboratory orgs default to it; nav shows a `طلبات التحاليل` tab first (with a badge = `awaitingResults`) only for laboratory orgs. `LabOrdersView` is self-contained (no props except `onError?: (msg: string) => void`).

- [ ] **Step 1: `LabOrderCard.tsx`** — one compact card: order number `طلب رقم {id}`, status pill (`statusLabelAr(status, "lab")`; amber for `sent_to_lab`, green for `results_ready`/`completed`), patient name and phone, date (`sentToLabAt` formatted `ar-SA-u-ca-gregory`, Gregorian, `nu-latn` digits), test count (`groupItemsByPanel(items)` total item count), a home-collection badge `🏠 سحب منزلي` when `homeCollection`. The whole card is a button that calls `onOpen(order.id)`. Tailwind: `rounded-2xl bg-white p-4 shadow-sm w-full text-right`.

- [ ] **Step 2: `ResultUpload.tsx`** — props `{ orderId: number; disabled: boolean; onUploaded: () => void }`:

```tsx
"use client";
import React, { useRef, useState } from "react";
import { validateResultFiles } from "@/utils/labOrders";
import { uploadLabResults } from "../../_controllers/labPortal";

export default function ResultUpload({ orderId, disabled, onUploaded }: { orderId: number; disabled: boolean; onUploaded: () => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [files, setFiles] = useState<File[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState<number | null>(null);

  const pick = (list: FileList | null) => {
    const picked = Array.from(list ?? []);
    const check = validateResultFiles(picked.map((f) => ({ name: f.name, type: f.type, size: f.size })));
    setFiles(picked);
    setError(check.ok ? null : check.error);
  };

  const upload = async () => {
    const check = validateResultFiles(files.map((f) => ({ name: f.name, type: f.type, size: f.size })));
    if (!check.ok) { setError(check.error); return; }
    setError(null);
    setProgress(0);
    try {
      await uploadLabResults(orderId, files, setProgress);
      setFiles([]);
      if (input.current) input.current.value = "";
      onUploaded();
    } catch (e) {
      setError(e instanceof Error ? e.message : "تعذّر رفع الملفات");
    } finally {
      setProgress(null);
    }
  };

  return (
    <div className="rounded-2xl border border-dashed border-gray-300 p-4 space-y-3" dir="rtl">
      <p className="text-sm font-bold">رفع النتائج</p>
      <p className="text-xs text-gray-500">PDF أو صورة (JPG/PNG)، حتى ٥ ملفات، ١٠ ميجابايت لكل ملف. يمكنك التصوير بالكاميرا مباشرة.</p>
      <input ref={input} type="file" multiple accept="application/pdf,image/jpeg,image/png" capture="environment"
        disabled={disabled || progress !== null} onChange={(e) => pick(e.target.files)} className="block w-full text-sm" />
      {files.length > 0 && (
        <ul className="text-xs text-gray-700 space-y-1">{files.map((f) => <li key={f.name}>{f.name}</li>)}</ul>
      )}
      {error && <p className="text-sm text-red-600">{error}</p>}
      {progress !== null && (
        <div className="h-2 w-full rounded bg-gray-100"><div className="h-2 rounded bg-green-500" style={{ width: `${progress}%` }} /></div>
      )}
      <button type="button" onClick={upload} disabled={disabled || progress !== null || files.length === 0 || !!error}
        className="w-full rounded-full bg-green-600 py-3 text-sm font-bold text-white disabled:opacity-50">
        {progress !== null ? `جاري الرفع… ${progress}%` : "رفع الملفات"}
      </button>
    </div>
  );
}
```

`capture="environment"` lets phones open the camera; desktop browsers ignore it. If the input with `capture` prevents choosing existing files on iOS, render two buttons instead (one `capture`, one without) — keep one if testing on a phone isn't possible and note it in the report.

- [ ] **Step 3: `LabOrderDetail.tsx`** — props `{ orderId: number; onClose: () => void; onChanged: () => void }`. Loads `getLabOrder(orderId)`; shows:
  - header `طلب رقم {id}` + status pill + close button;
  - patient block: name, phone (`tel:` link), national ID, gender, date of birth; doctor name;
  - tests grouped with `groupItemsByPanel` (package headers in bold; singles under `تحاليل إضافية` when there are packages); a `يُرسل لمختبر خارجي` tag on `sendOut` items;
  - `🏠 سحب منزلي — تواصل مع المريض لتحديد الموعد` callout with the phone link when `homeCollection`;
  - `مستحقات المختبر: {formatSar(labAmount)}`;
  - results list: each row `fileName · fileSizeText(sizeBytes) · date` with `فتح` (calls `openLabResult(labResultUrl(id, r.id), { fileName })`, shows Arabic error inline) and `حذف` (confirm `هل تريد حذف هذا الملف؟`, calls `deleteLabResult`, reloads, calls `onChanged`). Hide `حذف` when `status === "completed"`.
  - `ResultUpload` with `disabled={status === "completed" || status === "cancelled"}`; `onUploaded` reloads the order and calls `onChanged`.
  - Render as a full-screen sheet on phones (`fixed inset-0 bg-white overflow-y-auto z-50`) and a centered panel from `md:` up (`md:inset-y-8 md:mx-auto md:max-w-2xl md:rounded-2xl`).

- [ ] **Step 4: `LabOrdersView.tsx`** — state: `status` filter (`"sent_to_lab" | "results_ready" | "completed" | ""`, default `"sent_to_lab"`), `q` (debounced 400 ms), `page`, orders, totals, loading, error, `openId`. Shows:
  - three filter chips with counts from `getLabSummary()` (`جديد ({awaitingResults})`, `النتائج جاهزة ({resultsReady})`, `مكتمل`) and `الكل`;
  - a search box `ابحث بالاسم أو الجوال أو رقم الطلب`;
  - the card list (one column on phones, two from `md:`), empty state `لا توجد طلبات`, error state with `إعادة المحاولة`;
  - "load more" button when `page < totalPages`;
  - `LabOrderDetail` when `openId` is set; `onChanged` refreshes list + summary.

- [ ] **Step 5: Wire into the portal**

In `bottomNavBar.tsx`: widen the view union to `"patients" | "registration" | "subscription" | "wallet" | "labOrders"`, add props `showLabOrders?: boolean` and `labBadge?: number`, and when `showLabOrders` render first a button (icon `Science` from `@mui/icons-material`, label `طلبات التحاليل`, a small red badge with `labBadge` when > 0) that calls `onToggleView("labOrders")`. Other org types: unchanged rendering.

In `orgPortal/page.tsx`:
- widen `currentView`'s type to include `"labOrders"`;
- after the organization loads, if `orgType === OrganizationTypes.Laboratory` (compare lower-cased) and there is no explicit `?view=` query, `setCurrentView("labOrders")`; also accept `?view=labOrders`;
- load `getLabSummary()` for lab orgs to feed `labBadge` (ignore errors);
- render `<LabOrdersView />` when `currentView === "labOrders"` (inside the existing container, above other views, same top header/name modal logic as other views);
- pass `showLabOrders={orgType is laboratory}` and `labBadge` to the nav;
- keep every existing branch untouched for non-lab orgs.

- [ ] **Step 6: Verify**

Run: `npm run lint && npm run test:lab-orders && npm run build`
Expected: no new lint errors, tests pass, build succeeds.
Manual (dev server `npm run dev`, a lab org user token in localStorage): lab user lands on the lab tab; a pharmacy user sees the old portal.

- [ ] **Step 7: Commit**

```bash
git add labass_patient/src/app/orgPortal
git commit -m "feat(lab-portal): lab orders inbox, order detail and result upload in the org portal"
```

---

### Task 4: Patient lab orders page

**Files:**
- Modify: `src/app/labOrders/page.tsx`
- Create: `src/app/labOrders/_controllers/labOrders.ts`

**Interfaces:**
- Consumes: Task 1 helpers, `openLabResult`.
- Produces: `setHomeCollection(orderId: number, enabled: boolean): Promise<PatientLabOrder>` (throws `Error(message)` with the server message), `type PatientLabOrder` (patient view shape, all new fields optional for older payloads).

- [ ] **Step 1: Controller** `src/app/labOrders/_controllers/labOrders.ts`:

```ts
import axios from "axios";

export interface ResultMeta { id: number; fileName: string; contentType: string; sizeBytes: number; uploadedAt: string }
export interface PatientLabOrder {
  id: number;
  status: string;
  patientAmount: number | string;
  patientPayment: "due" | "paid" | "waived";
  createdAt: string;
  program: string | null;
  coveredByProgram?: boolean;
  homeCollection?: boolean;
  homeCollectionAvailable?: boolean;
  doctorName?: string | null;
  lab?: { name: string | null; city: string | null; phoneNumber?: string | null } | null;
  items: { testName: string; code: string | null; price: number | string; isService?: boolean; panel?: { id: number; nameAr: string } | null }[];
  results?: ResultMeta[];
}

export async function setHomeCollection(orderId: number, enabled: boolean): Promise<PatientLabOrder> {
  const token = localStorage.getItem("labass_token");
  if (!token) throw new Error("يرجى تسجيل الدخول");
  try {
    const { data } = await axios.post(`${process.env.NEXT_PUBLIC_API_URL}/lab-orders/${orderId}/home-collection`, { enabled }, { headers: { Authorization: `Bearer ${token}` } });
    return data.data as PatientLabOrder;
  } catch (e) {
    const message = axios.isAxiosError(e) ? (e.response?.data as { message?: string } | undefined)?.message : undefined;
    throw new Error(message || "تعذّر تحديث السحب المنزلي");
  }
}
```

- [ ] **Step 2: Page** — in `src/app/labOrders/page.tsx`, use `PatientLabOrder` from the controller and, per order card:
  - tests rendered with `groupItemsByPanel(o.items)` (package headers when packages exist, `تحاليل إضافية` for singles), service items listed last;
  - total row: when `coveredByProgram && Number(patientAmount) === 0` → `مشمول في برنامجك`; when `coveredByProgram && amount > 0` → `التحاليل مشمولة في برنامجك` row plus `رسوم السحب المنزلي {formatSar(amount)}`; else `formatSar(amount)` (existing behaviour);
  - home collection toggle (a switch-like button) when `status === "awaiting_payment" && homeCollectionAvailable`: label `سحب منزلي +١٠٠ ريال` (use the service item price when present); disabled while saving; on success replace the order in state; on error show the message under the card; when turning it off on a covered order, `window.confirm("سيتم إرسال الطلب إلى المختبر مباشرة ولن يمكنك إضافة السحب المنزلي لاحقاً. هل تريد المتابعة؟")` first;
  - disable the existing `ادفع الآن` link while a home-collection change is saving (render it as a disabled button);
  - lab block (existing condition) adds the phone as a `tel:` link;
  - results block when `results?.length`: rows `fileName · date` with `فتح` → `openLabResult(\`${API}/lab-orders/${o.id}/results/${r.id}\`, { fileName })`; inline error on failure; one download at a time.
  - Older payloads (no new fields) render exactly as before.

- [ ] **Step 3: Verify and commit**

Run: `npm run lint && npm run build`
Expected: pass.

```bash
git add labass_patient/src/app/labOrders
git commit -m "feat(patient-web): lab order packages, coverage, home collection and result files"
```

---

### Task 5: Pending lab payment banner

**Files:**
- Create: `src/components/labOrders/PendingLabOrdersBanner.tsx`
- Modify: `src/app/landing/page.tsx`

- [ ] **Step 1: Banner** — client component; on mount, if `localStorage.labass_token` exists, `GET /lab-orders/mine`; count orders with `status === "awaiting_payment" && patientPayment === "due"`; render nothing on error or zero. Otherwise a full-width rounded card (`dir="rtl"`): `🧪 لديك تحاليل بانتظار الدفع` and a link: one order → `/payment?labOrderId={id}`; several → `/labOrders`.

- [ ] **Step 2: Landing** — render `<PendingLabOrdersBanner />` near the top of the landing page content, only when `loggedIn` is true (the page already tracks it).

- [ ] **Step 3: Verify and commit**

Run: `npm run lint && npm run build`

```bash
git add labass_patient/src/components/labOrders labass_patient/src/app/landing/page.tsx
git commit -m "feat(patient-web): pending lab payment banner on the landing page"
```

---

### Task 6: Admin: result files and lab price lists

**Files:**
- Modify: `src/features/dashboard/types/lab-order.types.ts`, `src/features/dashboard/api/lab-orders.api.ts`, `src/features/dashboard/hooks/use-lab-orders.ts`, `src/features/dashboard/constants/query-keys.ts`, `src/features/dashboard/components/labs/lab-orders-tab.tsx`, `src/app/(dashboard)/dashboard/labs/page.tsx`
- Create: `src/features/dashboard/components/labs/lab-price-list-tab.tsx`

**Interfaces:**
- Produces:
  - types: `LabOrderResultMeta`; `LabOrder` gains optional `coveredByProgram`, `homeCollection`, `resultsReadyAt`, `results`, and `LabOrderItem` gains optional `labCost`, `panelId`; `LabSummaryRow { id; name; city; phoneNumber; hasHomeCollection }`; `LabPanelRow { id; name; nameAr; program; total; available; tests: LabPanelTest[] }`; `LabPanelTest { labTestId; testName; nameAr; code; patientPrice; sendOut }`
  - api: `getLabOrderDetail(id)` (`GET /lab-orders/:id`), `uploadLabOrderResults(id, files)` (multipart `files` via `apiClient.post` with `FormData`), `deleteLabOrderResult(id, resultId)`, `getPricedLabs()` (`GET /lab-orders/labs`), `getLabPanels(labId)` (`GET /labs/:labId/panels`), `searchLabPriceList(labId, q)` (`GET /labs/:labId/catalog?q=&limit=200`), `downloadLabOrderResult(id, resultId)` returning a `Blob` via `apiClient.get(..., { responseType: "blob" })`
  - hooks: `useLabOrderDetail(id)`, `useUploadLabOrderResults()`, `useDeleteLabOrderResult()`, `usePricedLabs()`, `useLabPanels(labId)`, `useLabPriceList(labId, q)`

- [ ] **Step 1: Types, API, hooks** as listed, following the file's existing style (`apiClient`, `data.data`). Query keys under `labs`: `orderDetail(id)`, `pricedLabs()`, `panels(labId)`, `priceList(labId, q)`. Mutations invalidate `["labs"]`.

- [ ] **Step 2: Results in the order dialog** — in `ManageOrderDialog` add a "Results" section after the lab/payout section: loads `useLabOrderDetail(order.id)`; lists files (name, size, date) with `Open` (downloads the blob with `downloadLabOrderResult`, opens it via `URL.createObjectURL` in a new tab, revokes after 60 s) and `Delete` (confirm; disabled when `status === "completed"`); an upload `Input type="file" multiple accept="application/pdf,image/jpeg,image/png"` + `Upload` button (validate with `validateResultFiles`, show errors; disabled unless `status` is `sent_to_lab` or `results_ready`). Show `resultsReadyAt` when set.

- [ ] **Step 3: Price list tab** — `lab-price-list-tab.tsx`: a lab `Select` from `usePricedLabs()`; for the chosen lab: a packages table (Arabic name, English name, program, tests count, total, available badge; expandable row listing the tests) from `useLabPanels`; a tests table with search (`useLabPriceList`, debounced) showing test name, Arabic name, code, patient price, send-out badge, TAT, sample. Header note: `Read-only. Prices come from the lab's imported price sheet; re-run the import script to change them. Lab cost and margin are not exposed by the API yet.` In `labs/page.tsx` add a third tab trigger `Price lists` rendering this component.

- [ ] **Step 4: Verify and commit**

Run: `npm run lint && npm run build`
Expected: pass.

```bash
git add labass_patient/src/features/dashboard "labass_patient/src/app/(dashboard)/dashboard/labs/page.tsx"
git commit -m "feat(dashboard): lab order result files and read-only lab price lists"
```

---

### Task 7: Full verification

- [ ] **Step 1:** `npm run lint` — no new errors.
- [ ] **Step 2:** `npm run test:lab-orders && npm run test:consultation-guard && npm run test:video-call` — all pass.
- [ ] **Step 3:** `npm run build` — succeeds.
- [ ] **Step 4:** Manual smoke on the dev server against the test backend (with the owner): lab user (`+966500000003` as a Raidx marketer) sees the lab tab, opens an order, uploads a PDF and a phone photo, deletes one; patient (`+966500000001`) sees grouped tests, toggles home collection on an unpaid single-visit order, opens a result; admin sees result files and Raidx's price list.
