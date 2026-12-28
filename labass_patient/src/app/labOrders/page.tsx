"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import axios from "axios";
import Header from "../../components/common/header";

/* My lab orders (B2C): tests my doctor asked me to take under my program or visit.
   Pay here; Labass then names the lab and handles paying it. */

interface LabOrder {
  id: number;
  status: string;
  patientAmount: number | string;
  patientPayment: "due" | "paid" | "waived";
  createdAt: string;
  program: string | null;
  lab?: { name: string | null; city: string | null; phoneNumber?: string | null } | null;
  items: { testName: string; code: string | null; price: number | string }[];
}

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
  const [orders, setOrders] = useState<LabOrder[] | null>(null);
  const [error, setError] = useState<string | null>(null);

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
            <ul className="mt-3 divide-y text-sm">
              {o.items.map((it, i) => (
                <li key={i} className="flex items-center justify-between py-2">
                  <span>{it.testName}{it.code ? <span className="text-gray-400"> · {it.code}</span> : null}</span>
                  <span className="font-mono text-gray-700">{money(it.price)} ريال</span>
                </li>
              ))}
            </ul>
            <div className="mt-3 flex items-center justify-between">
              <div className="text-sm">
                <span className="text-gray-500">الإجمالي </span>
                <b>{o.patientPayment === "waived" ? "مشمول في برنامجك" : `${money(o.patientAmount)} ريال`}</b>
              </div>
              {o.patientPayment === "due" && o.status !== "cancelled" && (
                <Link href={`/payment?labOrderId=${o.id}`} className="rounded-full bg-custom-green px-5 py-2 text-sm font-bold text-white">ادفع الآن</Link>
              )}
            </div>
            {o.lab && (o.status === "sent_to_lab" || o.status === "results_ready" || o.status === "completed") && (
              <div className="mt-3 rounded-xl bg-gray-50 p-3 text-sm">
                <div className="text-gray-500 text-xs">المختبر</div>
                <div className="font-medium">{o.lab.name ?? "المختبر"}{o.lab.city ? ` · ${o.lab.city}` : ""}</div>
                <div className="text-xs text-gray-500 mt-1">الدفع تم عبر لاباس، لا تدفع شيئاً في المختبر.</div>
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
