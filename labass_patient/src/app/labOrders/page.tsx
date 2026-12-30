"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import axios from "axios";
import Header from "../../components/common/header";
import { fileSizeText, formatLabDate, formatSar, groupItemsByPanel, serviceItems } from "../../utils/labOrders";
import { openLabResult } from "../../utils/labResultDownload";
import { setHomeCollection, type PatientLabOrder } from "./_controllers/labOrders";

/* My lab orders (B2C): tests my doctor asked me to take under my program or visit.
   Pay here; Labass then names the lab and handles paying it. */

const STATUS_AR: Record<string, string> = {
  awaiting_payment: "بانتظار الدفع",
  paid: "مدفوع، بانتظار تحديد المختبر",
  sent_to_lab: "أُرسل إلى المختبر",
  results_ready: "النتائج جاهزة",
  completed: "مكتمل",
  cancelled: "ملغي",
};
const PROGRAM_AR: Record<string, string> = { womensHealth: "صحة المرأة", sexualHealth: "الصحة الجنسية" };
const money = (n: number | string) => Number(n).toLocaleString("ar-SA", { useGrouping: false });
const when = (iso: string) => new Date(iso).toLocaleDateString("ar-SA-u-ca-gregory", { day: "numeric", month: "long", year: "numeric" });

function LabOrdersList() {
  const router = useRouter();
  const params = useSearchParams();
  const justPaid = params.get("paid");
  const [orders, setOrders] = useState<PatientLabOrder[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [savingId, setSavingId] = useState<number | null>(null);
  const [cardErrors, setCardErrors] = useState<Record<number, string>>({});
  const [openingKey, setOpeningKey] = useState<string | null>(null);
  const [resultErrors, setResultErrors] = useState<Record<number, string>>({});

  const toggleHome = async (o: PatientLabOrder, enabled: boolean) => {
    if (savingId !== null) return;
    if (!enabled && o.coveredByProgram && !window.confirm("سيتم إرسال الطلب إلى المختبر مباشرة ولن يمكنك إضافة السحب المنزلي لاحقاً. هل تريد المتابعة؟")) return;
    setSavingId(o.id);
    setCardErrors((c) => ({ ...c, [o.id]: "" }));
    try {
      const updated = await setHomeCollection(o.id, enabled);
      setOrders((list) => list && list.map((x) => (x.id === o.id ? updated : x)));
    } catch (e) {
      setCardErrors((c) => ({ ...c, [o.id]: e instanceof Error ? e.message : "تعذّر تحديث السحب المنزلي" }));
    } finally {
      setSavingId(null);
    }
  };

  const openResult = async (orderId: number, r: { id: number; fileName: string }) => {
    if (openingKey) return;
    setOpeningKey(`${orderId}:${r.id}`);
    setResultErrors((c) => ({ ...c, [orderId]: "" }));
    try {
      await openLabResult(`${process.env.NEXT_PUBLIC_API_URL}/lab-orders/${orderId}/results/${r.id}`, { fileName: r.fileName });
    } catch (e) {
      setResultErrors((c) => ({ ...c, [orderId]: e instanceof Error ? e.message : "تعذّر تحميل الملف" }));
    } finally {
      setOpeningKey(null);
    }
  };

  useEffect(() => {
    const token = localStorage.getItem("labass_token");
    if (!token) { router.push("/login"); return; }
    axios
      .get(`${process.env.NEXT_PUBLIC_API_URL}/lab-orders/mine`, { headers: { Authorization: `Bearer ${token}` } })
      .then(({ data }) => setOrders(Array.isArray(data.data) ? data.data : []))
      .catch(() => setError("تعذّر تحميل طلبات التحاليل."));
  }, [router]);

  return (
    <div className="bg-gray-100 min-h-screen" dir="rtl">
      <Header title="طلبات التحاليل" showBackButton />
      <div className="pt-16 px-4 pb-10 max-w-2xl mx-auto space-y-4">
        {justPaid && (
          <div className="rounded-2xl bg-green-50 border border-green-200 p-4 text-sm text-green-800">
            ✅ تم استلام دفعتك لطلب رقم {justPaid}. سيتواصل معك فريق لاباس لتحديد المختبر وموعد السحب.
          </div>
        )}
        {error && <div className="rounded-2xl bg-red-50 p-4 text-sm text-red-700">{error}</div>}
        {orders === null && !error && <div className="text-center text-gray-500 py-10">جاري التحميل…</div>}
        {orders && orders.length === 0 && (
          <div className="rounded-2xl bg-white p-6 text-center text-gray-600">
            لا توجد طلبات تحاليل بعد. عندما يطلب طبيبك تحاليل ستظهر هنا.
          </div>
        )}
        {orders?.map((o) => (
          <div key={o.id} className="rounded-2xl bg-white p-4 shadow-sm">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="font-bold text-gray-900">طلب رقم {o.id}</div>
                <div className="text-xs text-gray-500 mt-0.5">{when(o.createdAt)}{o.program && PROGRAM_AR[o.program] ? ` · ${PROGRAM_AR[o.program]}` : ""}</div>
              </div>
              <span className={`text-xs font-bold rounded-full px-3 py-1 ${o.status === "cancelled" ? "bg-gray-100 text-gray-600" : o.status === "awaiting_payment" ? "bg-amber-50 text-amber-700" : "bg-green-50 text-green-700"}`}>
                {STATUS_AR[o.status] ?? o.status}
              </span>
            </div>
            {(() => {
              const groups = groupItemsByPanel(o.items);
              const services = serviceItems(o.items);
              const hasPanel = groups.some((g) => g.panel);
              const row = (it: PatientLabOrder["items"][number], i: number) => (
                <li key={i} className="flex items-center justify-between py-2">
                  <span>{it.testName}{it.code ? <span className="text-gray-400"> · {it.code}</span> : null}</span>
                  <span className="font-mono text-gray-700">{money(it.price)} ريال</span>
                </li>
              );
              return (
                <div className="mt-3 text-sm">
                  {groups.map((g, gi) => (
                    <div key={g.panel ? `p${g.panel.id}` : "singles"} className={gi > 0 ? "mt-2" : ""}>
                      {g.panel ? (
                        <div className="text-xs font-bold text-gray-700 bg-gray-50 rounded-lg px-3 py-1.5">{g.panel.nameAr}</div>
                      ) : hasPanel ? (
                        <div className="text-xs font-bold text-gray-700 bg-gray-50 rounded-lg px-3 py-1.5">تحاليل إضافية</div>
                      ) : null}
                      <ul className="divide-y">{g.items.map(row)}</ul>
                    </div>
                  ))}
                  {services.length > 0 && <ul className="divide-y border-t mt-2">{services.map(row)}</ul>}
                </div>
              );
            })()}
            <div className="mt-3 flex items-center justify-between gap-3">
              <div className="text-sm">
                {o.coveredByProgram && Number(o.patientAmount) > 0 ? (
                  <>
                    <div className="text-green-700">التحاليل مشمولة في برنامجك</div>
                    <div><span className="text-gray-500">رسوم السحب المنزلي </span><b>{formatSar(o.patientAmount)}</b></div>
                  </>
                ) : (
                  <>
                    <span className="text-gray-500">الإجمالي </span>
                    <b>{(o.coveredByProgram && Number(o.patientAmount) === 0) || o.patientPayment === "waived" ? "مشمول في برنامجك" : `${money(o.patientAmount)} ريال`}</b>
                  </>
                )}
              </div>
              {o.patientPayment === "due" && o.status !== "cancelled" && (
                savingId === o.id ? (
                  <button type="button" disabled className="rounded-full bg-custom-green px-5 py-2 text-sm font-bold text-white opacity-50 cursor-not-allowed">ادفع الآن</button>
                ) : (
                  <Link href={`/payment?labOrderId=${o.id}`} className="rounded-full bg-custom-green px-5 py-2 text-sm font-bold text-white">ادفع الآن</Link>
                )
              )}
            </div>
            {o.status === "awaiting_payment" && o.homeCollectionAvailable && (() => {
              const price = serviceItems(o.items)[0]?.price ?? 100;
              const on = !!o.homeCollection;
              return (
                <button
                  type="button"
                  role="switch"
                  aria-checked={on}
                  disabled={savingId === o.id}
                  onClick={() => toggleHome(o, !on)}
                  className="mt-3 w-full flex items-center justify-between rounded-xl bg-gray-50 px-3 py-2.5 text-sm disabled:opacity-50"
                >
                  <span>سحب منزلي +{money(price)} ريال</span>
                  <span className={`relative inline-block h-6 w-11 rounded-full transition-colors ${on ? "bg-custom-green" : "bg-gray-300"}`}>
                    <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${on ? "right-0.5" : "right-[1.375rem]"}`} />
                  </span>
                </button>
              );
            })()}
            {cardErrors[o.id] && <div className="mt-2 text-xs text-red-700">{cardErrors[o.id]}</div>}
            {o.lab && (o.status === "sent_to_lab" || o.status === "results_ready" || o.status === "completed") && (
              <div className="mt-3 rounded-xl bg-gray-50 p-3 text-sm">
                <div className="text-gray-500 text-xs">المختبر</div>
                <div className="font-medium">{o.lab.name ?? "المختبر"}{o.lab.city ? ` · ${o.lab.city}` : ""}</div>
                {o.lab.phoneNumber && <a href={`tel:${o.lab.phoneNumber}`} dir="ltr" className="block text-right text-sm text-blue-700 mt-1">{o.lab.phoneNumber}</a>}
                <div className="text-xs text-gray-500 mt-1">الدفع تم عبر لاباس، لا تدفع شيئاً في المختبر.</div>
              </div>
            )}
            {o.results && o.results.length > 0 && (
              <div className="mt-3 rounded-xl bg-gray-50 p-3 text-sm">
                <div className="text-gray-500 text-xs mb-1">نتائج التحاليل</div>
                <ul className="divide-y">
                  {o.results.map((r) => (
                    <li key={r.id} className="flex items-center justify-between gap-3 py-2">
                      <span className="min-w-0 truncate">{r.fileName} · {formatLabDate(r.uploadedAt)}<span className="text-gray-400"> · {fileSizeText(r.sizeBytes)}</span></span>
                      <button type="button" disabled={openingKey !== null} onClick={() => openResult(o.id, r)} className="shrink-0 rounded-full border border-custom-green px-4 py-1 text-xs font-bold text-custom-green disabled:opacity-50">
                        {openingKey === `${o.id}:${r.id}` ? "…" : "فتح"}
                      </button>
                    </li>
                  ))}
                </ul>
                {resultErrors[o.id] && <div className="mt-2 text-xs text-red-700">{resultErrors[o.id]}</div>}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

export default function LabOrdersPage() {
  return (
    <Suspense fallback={null}>
      <LabOrdersList />
    </Suspense>
  );
}
