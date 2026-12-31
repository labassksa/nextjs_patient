"use client";

/* Package visit booking (women's health program): the consultation was just created from
   the patient's package; this books its slot on the program doctor's calendar. Same steps as
   the mobile app's SlotPickerPage. Backing out keeps the consultation. */

import React, { Suspense, useState } from "react";
import axios from "axios";
import { useRouter, useSearchParams } from "next/navigation";
import AppointmentPicker, { SLOT_MINUTES, formatSlot } from "@/components/booking/AppointmentPicker";

const FOLLOW_UP_MINUTES = 15;
const PROVIDERS: Record<string, string> = { womensHealth: "د. سارة الشهري" };

function BookVisit() {
  const router = useRouter();
  const params = useSearchParams();
  const consultationId = Number(params.get("consultationId"));
  const bundleType = params.get("bundleType") || "womensHealth";
  const followUp = params.get("followUp") === "1";
  const [slot, setSlot] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [booked, setBooked] = useState<string | null>(null);
  const next = `/completeInfo?consultationId=${consultationId}`;

  if (!consultationId) {
    return <p className="p-6 text-center text-sm text-red-600">رابط الحجز غير صحيح</p>;
  }

  const book = async () => {
    if (!slot || saving) return;
    const token = localStorage.getItem("labass_token");
    if (!token) { router.push("/login"); return; }
    setSaving(true);
    setError(null);
    try {
      await axios.post(
        `${process.env.NEXT_PUBLIC_API_URL}/appointments`,
        { doctorKey: bundleType, startAt: slot, consultationId },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setBooked(slot);
    } catch (e) {
      const res = axios.isAxiosError(e) ? e.response : undefined;
      const code = (res?.data as { code?: string } | undefined)?.code;
      const message = (res?.data as { message?: string } | undefined)?.message;
      if (code === "EXISTS") { router.push(next); return; } // this visit already has a slot
      if (code === "SLOT" || res?.status === 409) setSlot(null);
      setError(message || "تعذّر حجز الموعد، حاولي مرة أخرى");
    } finally {
      setSaving(false);
    }
  };

  if (booked) {
    return (
      <div className="mx-auto max-w-xl p-6 text-center" dir="rtl">
        <div className="text-4xl">✓</div>
        <h1 className="mt-2 text-lg font-bold">تم حجز موعدك</h1>
        <p className="mt-1 text-sm text-gray-600">{formatSlot(booked)}</p>
        <button type="button" onClick={() => router.push(next)} className="mt-6 w-full rounded-xl bg-teal-600 py-3 text-sm font-bold text-white">
          متابعة
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-xl p-4" dir="rtl">
      <h1 className="text-lg font-bold">{followUp ? "احجزي موعد المتابعة" : "احجزي موعد الاستشارة"}</h1>
      <p className="mt-1 text-sm text-gray-600">اختاري الوقت المناسب لزيارتك القادمة من باقتك.</p>
      <div className="mt-4">
        <AppointmentPicker
          doctorKey={bundleType}
          value={slot}
          onChange={setSlot}
          durationMin={followUp ? FOLLOW_UP_MINUTES : SLOT_MINUTES}
          providerLabel={PROVIDERS[bundleType] ?? ""}
          followUp={followUp}
        />
      </div>
      {error && <p className="mt-3 text-center text-sm text-red-600">{error}</p>}
      <button type="button" onClick={book} disabled={!slot || saving} className="mt-4 w-full rounded-xl bg-teal-600 py-3 text-sm font-bold text-white disabled:opacity-50">
        {saving ? "جاري الحجز…" : "تأكيد الموعد"}
      </button>
      <button type="button" onClick={() => router.push(next)} className="mt-2 w-full py-2 text-sm text-gray-500">
        الحجز لاحقاً
      </button>
    </div>
  );
}

export default function BookVisitPage() {
  return (
    <Suspense fallback={null}>
      <BookVisit />
    </Suspense>
  );
}
