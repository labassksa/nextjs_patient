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

export function statusPillClass(status: string): string {
  if (status === "sent_to_lab") return "bg-amber-100 text-amber-800";
  if (status === "results_ready" || status === "completed") return "bg-green-100 text-green-800";
  return "bg-gray-100 text-gray-700";
}

export function formatLabDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("ar-SA-u-ca-gregory-nu-latn", { year: "numeric", month: "short", day: "numeric" });
}
