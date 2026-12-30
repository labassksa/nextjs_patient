"use client";
import React from "react";
import { formatLabDate, groupItemsByPanel, statusLabelAr, statusPillClass } from "@/utils/labOrders";
import type { LabPortalOrder } from "../../_controllers/labPortal";

export default function LabOrderCard({ order, onOpen }: { order: LabPortalOrder; onOpen: (id: number) => void }) {
  const testCount = groupItemsByPanel(order.items).reduce((n, g) => n + g.items.length, 0);
  return (
    <button type="button" onClick={() => onOpen(order.id)} dir="rtl"
      className="rounded-2xl bg-white p-4 shadow-sm w-full text-right border border-gray-100 space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="font-bold text-sm">طلب رقم {order.id}</span>
        <span className={`rounded-full px-3 py-1 text-xs font-bold ${statusPillClass(order.status)}`}>{statusLabelAr(order.status, "lab")}</span>
      </div>
      <p className="text-sm text-gray-900">{order.patient.name ?? "—"}</p>
      <p className="text-xs text-gray-500" dir="ltr" style={{ textAlign: "right" }}>{order.patient.phoneNumber ?? ""}</p>
      <div className="flex flex-wrap items-center gap-2 text-xs text-gray-600">
        <span>{formatLabDate(order.sentToLabAt ?? order.createdAt)}</span>
        <span>· {testCount} تحليل</span>
        {order.homeCollection && <span className="rounded-full bg-blue-50 px-2 py-0.5 text-blue-700">🏠 سحب منزلي</span>}
      </div>
    </button>
  );
}
