"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import axios from "axios";

/* Landing-page nudge: lab orders waiting for the patient's payment. Renders nothing on error or zero. */
export default function PendingLabOrdersBanner() {
  const [pendingIds, setPendingIds] = useState<number[]>([]);

  useEffect(() => {
    const token = localStorage.getItem("labass_token");
    if (!token) return;
    let cancelled = false;
    axios
      .get(`${process.env.NEXT_PUBLIC_API_URL}/lab-orders/mine`, { headers: { Authorization: `Bearer ${token}` } })
      .then(({ data }) => {
        if (cancelled) return;
        const list: { id: number; status: string; patientPayment: string }[] = Array.isArray(data?.data) ? data.data : [];
        setPendingIds(list.filter((o) => o.status === "awaiting_payment" && o.patientPayment === "due").map((o) => o.id));
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, []);

  if (pendingIds.length === 0) return null;
  const href = pendingIds.length === 1 ? `/payment?labOrderId=${pendingIds[0]}` : "/labOrders";
  return (
    <div dir="rtl" className="w-full px-4 pt-3 pb-2">
      <div className="w-full rounded-2xl bg-amber-50 border border-amber-200 p-4 flex items-center justify-between gap-3">
        <div className="font-bold text-amber-900 text-sm">🧪 لديك تحاليل بانتظار الدفع</div>
        <Link href={href} className="shrink-0 rounded-full bg-custom-green px-5 py-2 text-sm font-bold text-white">
          {pendingIds.length === 1 ? "ادفع الآن" : "عرض الطلبات"}
        </Link>
      </div>
    </div>
  );
}
