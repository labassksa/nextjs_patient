"use client";
import React, { useCallback, useEffect, useState } from "react";
import { fileSizeText, formatLabDate, formatSar, groupItemsByPanel, statusLabelAr, statusPillClass } from "@/utils/labOrders";
import { openLabResult } from "@/utils/labResultDownload";
import { deleteLabResult, getLabOrder, labResultUrl, type LabPortalOrder } from "../../_controllers/labPortal";
import ResultUpload from "./ResultUpload";

const GENDER_AR: Record<string, string> = { male: "ذكر", female: "أنثى" };

export default function LabOrderDetail({ orderId, onClose, onChanged }: { orderId: number; onClose: () => void; onChanged: () => void }) {
  const [order, setOrder] = useState<LabPortalOrder | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [fileError, setFileError] = useState<{ id: number; message: string } | null>(null);

  const load = useCallback(async () => {
    try {
      setOrder(await getLabOrder(orderId));
      setLoadError(null);
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : "تعذّر تحميل الطلب");
    }
  }, [orderId]);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => { document.body.style.overflow = prev; window.removeEventListener("keydown", onKey); };
  }, [onClose]);

  const [busy, setBusy] = useState<{ id: number; kind: "open" | "delete" } | null>(null);

  const open = async (r: { id: number; fileName: string }) => {
    if (busy) return;
    setFileError(null);
    setBusy({ id: r.id, kind: "open" });
    try { await openLabResult(labResultUrl(orderId, r.id), { fileName: r.fileName }); }
    catch (e) { setFileError({ id: r.id, message: e instanceof Error ? e.message : "تعذّر فتح الملف" }); }
    finally { setBusy(null); }
  };

  const remove = async (id: number) => {
    if (!window.confirm("هل تريد حذف هذا الملف؟")) return;
    if (busy) return;
    setFileError(null);
    setBusy({ id, kind: "delete" });
    try {
      await deleteLabResult(orderId, id);
      await load();
      onChanged();
    } catch (e) { setFileError({ id, message: e instanceof Error ? e.message : "تعذّر حذف الملف" }); }
    finally { setBusy(null); }
  };

  const refreshed = () => { load(); onChanged(); };
  const groups = order ? groupItemsByPanel(order.items) : [];
  const hasPackages = groups.some((g) => g.panel);
  const phone = order?.patient.phoneNumber;

  return (
    <>
    <div className="hidden md:block fixed inset-0 bg-black/40 z-40" onClick={onClose} aria-hidden="true" />
    <div className="fixed inset-0 bg-white overflow-y-auto z-50 md:inset-y-8 md:mx-auto md:max-w-2xl md:rounded-2xl md:shadow-2xl md:border" dir="rtl" role="dialog" aria-modal="true">
      <div className="sticky top-0 bg-white border-b px-4 py-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h2 className="font-bold">طلب رقم {orderId}</h2>
          {order && <span className={`rounded-full px-3 py-1 text-xs font-bold ${statusPillClass(order.status)}`}>{statusLabelAr(order.status, "lab")}</span>}
        </div>
        <button type="button" onClick={onClose} aria-label="إغلاق" className="text-2xl leading-none px-2">×</button>
      </div>
      <div className="p-4 space-y-4">
        {loadError && (
          <div className="text-center space-y-2">
            <p className="text-sm text-red-600">{loadError}</p>
            <button type="button" onClick={load} className="rounded-full border px-4 py-2 text-sm">إعادة المحاولة</button>
          </div>
        )}
        {!order && !loadError && <p className="text-center text-sm text-gray-500">جاري التحميل…</p>}
        {order && (
          <>
            <section className="rounded-2xl bg-gray-50 p-4 text-sm space-y-1">
              <p><span className="text-gray-500">المريض: </span>{order.patient.name ?? "—"}</p>
              {phone && <p><span className="text-gray-500">الجوال: </span><a href={`tel:${phone}`} dir="ltr" className="text-blue-600 underline">{phone}</a></p>}
              {order.patient.nationalId && <p><span className="text-gray-500">رقم الهوية: </span>{order.patient.nationalId}</p>}
              {order.patient.gender && <p><span className="text-gray-500">الجنس: </span>{GENDER_AR[order.patient.gender.toLowerCase()] ?? order.patient.gender}</p>}
              {order.patient.dateOfBirth && <p><span className="text-gray-500">تاريخ الميلاد: </span>{formatLabDate(order.patient.dateOfBirth)}</p>}
              {order.doctorName && <p><span className="text-gray-500">الطبيب: </span>{order.doctorName}</p>}
            </section>

            {order.homeCollection && (
              <div className="rounded-2xl bg-blue-50 p-4 text-sm text-blue-900">
                🏠 سحب منزلي — تواصل مع المريض لتحديد الموعد
                {phone && <> <a href={`tel:${phone}`} dir="ltr" className="font-bold underline">{phone}</a></>}
              </div>
            )}

            <section className="space-y-3">
              <h3 className="text-sm font-bold">التحاليل</h3>
              {groups.map((g, gi) => (
                <div key={g.panel?.id ?? `s${gi}`} className="space-y-1">
                  {g.panel ? <p className="text-sm font-bold">{g.panel.nameAr}</p> : hasPackages ? <p className="text-sm font-bold">تحاليل إضافية</p> : null}
                  <ul className="text-sm text-gray-700 space-y-1">
                    {g.items.map((it, ii) => (
                      <li key={`${it.testName}-${ii}`} className="flex flex-wrap items-center gap-2">
                        <span>{it.testName}</span>
                        {it.sendOut && <span className="rounded-full bg-purple-50 px-2 py-0.5 text-xs text-purple-700">يُرسل لمختبر خارجي</span>}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </section>

            <p className="text-sm font-bold">مستحقات المختبر: {formatSar(order.labAmount)}</p>

            <section className="space-y-2">
              <h3 className="text-sm font-bold">النتائج</h3>
              {order.results.length === 0 && <p className="text-xs text-gray-500">لم يتم رفع نتائج بعد</p>}
              {order.results.map((r) => (
                <div key={r.id} className="rounded-xl border p-3 text-xs space-y-1">
                  <p className="break-all">{r.fileName} · {fileSizeText(r.sizeBytes)} · {formatLabDate(r.uploadedAt)}</p>
                  <div className="flex gap-4 text-sm">
                    <button type="button" disabled={busy?.id === r.id} onClick={() => open(r)} className="text-blue-600 font-bold disabled:opacity-50">فتح</button>
                    {order.status !== "completed" && <button type="button" disabled={busy?.kind === "delete" || busy?.id === r.id} onClick={() => remove(r.id)} className="text-red-600 font-bold disabled:opacity-50">حذف</button>}
                  </div>
                  {fileError?.id === r.id && <p className="text-red-600">{fileError.message}</p>}
                </div>
              ))}
            </section>

            {order.status === "completed" || order.status === "cancelled" ? (
              <p className="text-sm text-gray-500">{order.status === "completed" ? "الطلب مكتمل — لا يمكن رفع ملفات جديدة" : "الطلب ملغي — لا يمكن رفع ملفات جديدة"}</p>
            ) : (
              <ResultUpload orderId={orderId} disabled={false} onUploaded={refreshed} />
            )}
          </>
        )}
      </div>
    </div>
    </>
  );
}
