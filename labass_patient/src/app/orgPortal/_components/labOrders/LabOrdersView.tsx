"use client";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { getLabSummary, listLabOrders, type LabPortalOrder } from "../../_controllers/labPortal";
import LabOrderCard from "./LabOrderCard";
import LabOrderDetail from "./LabOrderDetail";

type StatusFilter = "sent_to_lab" | "results_ready" | "completed" | "";
const LIMIT = 20;

export default function LabOrdersView({ onError, onSummary, initialSummary }: { onError?: (msg: string) => void; onSummary?: (s: { awaitingResults: number; resultsReady: number }) => void; initialSummary?: { awaitingResults: number; resultsReady: number } }) {
  const [status, setStatus] = useState<StatusFilter>("sent_to_lab");
  const [qInput, setQInput] = useState("");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [orders, setOrders] = useState<LabPortalOrder[]>([]);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [openId, setOpenId] = useState<number | null>(null);
  const [summary, setSummary] = useState<{ awaitingResults: number; resultsReady: number } | null>(initialSummary ?? null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const t = setTimeout(() => { setQ(qInput.trim()); setPage(1); }, 400);
    return () => clearTimeout(t);
  }, [qInput]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    if (page === 1) setOrders([]);
    listLabOrders({ status: status || undefined, q: q || undefined, page, limit: LIMIT })
      .then((res) => {
        if (cancelled) return;
        setOrders((prev) => (page === 1 ? res.orders : [...prev, ...res.orders]));
        setTotalPages(res.totalPages);
      })
      .catch((e) => {
        if (cancelled) return;
        const msg = e instanceof Error ? e.message : "تعذّر تحميل الطلبات";
        setError(msg);
        onError?.(msg);
      })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, q, page, reloadKey]);

  const skipSummary = useRef(!!initialSummary); // page already fetched it for the first load
  useEffect(() => {
    if (skipSummary.current) { skipSummary.current = false; return; }
    getLabSummary().then((s) => { setSummary(s); onSummary?.(s); }).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reloadKey]);

  const closeDetail = useCallback(() => setOpenId(null), []);

  const refresh = useCallback(() => {
    setPage(1);
    setReloadKey((k) => k + 1);
  }, []);

  const chips: { value: StatusFilter; label: string }[] = [
    { value: "sent_to_lab", label: `جديد${summary ? ` (${summary.awaitingResults})` : ""}` },
    { value: "results_ready", label: `النتائج جاهزة${summary ? ` (${summary.resultsReady})` : ""}` },
    { value: "completed", label: "مكتمل" },
    { value: "", label: "الكل" },
  ];

  return (
    <div className="p-4 space-y-4" dir="rtl">
      <div className="flex gap-2 overflow-x-auto pb-1">
        {chips.map((c) => (
          <button key={c.value || "all"} type="button" onClick={() => { setStatus(c.value); setPage(1); }}
            className={`whitespace-nowrap rounded-full px-4 py-2 text-sm font-bold ${status === c.value ? "bg-green-600 text-white" : "bg-gray-100 text-gray-700"}`}>
            {c.label}
          </button>
        ))}
      </div>
      <input type="search" value={qInput} onChange={(e) => setQInput(e.target.value)}
        placeholder="ابحث بالاسم أو الجوال أو رقم الطلب"
        className="w-full rounded-full border border-gray-300 px-4 py-2 text-sm" />

      {error && (
        <div className="text-center space-y-2">
          <p className="text-sm text-red-600">{error}</p>
          <button type="button" onClick={refresh} className="rounded-full border px-4 py-2 text-sm">إعادة المحاولة</button>
        </div>
      )}
      {!error && !loading && orders.length === 0 && <p className="text-center text-sm text-gray-500 py-8">لا توجد طلبات</p>}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {orders.map((o) => <LabOrderCard key={o.id} order={o} onOpen={setOpenId} />)}
      </div>
      {loading && <p className="text-center text-sm text-gray-500">جاري التحميل…</p>}
      {!loading && !error && page < totalPages && (
        <button type="button" onClick={() => setPage((p) => p + 1)} className="w-full rounded-full border py-3 text-sm font-bold">تحميل المزيد</button>
      )}
      {openId !== null && <LabOrderDetail orderId={openId} onClose={closeDetail} onChanged={refresh} />}
    </div>
  );
}
