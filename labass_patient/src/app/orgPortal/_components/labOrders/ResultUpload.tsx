"use client";
import React, { useRef, useState } from "react";
import { validateResultFiles } from "@/utils/labOrders";
import { uploadLabResults } from "../../_controllers/labPortal";

const ACCEPT = "application/pdf,image/jpeg,image/png";

export default function ResultUpload({ orderId, disabled, onUploaded }: { orderId: number; disabled: boolean; onUploaded: () => void }) {
  const cameraInput = useRef<HTMLInputElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const [files, setFiles] = useState<File[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const busy = disabled || progress !== null;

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
      if (cameraInput.current) cameraInput.current.value = "";
      if (fileInput.current) fileInput.current.value = "";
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
      {/* Two inputs: iOS can't pick existing files from an input with `capture`. */}
      <input ref={cameraInput} type="file" multiple accept={ACCEPT} capture="environment" className="hidden"
        disabled={busy} onChange={(e) => pick(e.target.files)} />
      <input ref={fileInput} type="file" multiple accept={ACCEPT} className="hidden"
        disabled={busy} onChange={(e) => pick(e.target.files)} />
      <div className="flex gap-2">
        <button type="button" disabled={busy} onClick={() => cameraInput.current?.click()}
          className="flex-1 rounded-full border border-gray-300 py-2 text-sm disabled:opacity-50">📷 تصوير بالكاميرا</button>
        <button type="button" disabled={busy} onClick={() => fileInput.current?.click()}
          className="flex-1 rounded-full border border-gray-300 py-2 text-sm disabled:opacity-50">📁 اختيار ملف</button>
      </div>
      {files.length > 0 && (
        <ul className="text-xs text-gray-700 space-y-1">{files.map((f, i) => <li key={`${f.name}-${i}`}>{f.name}</li>)}</ul>
      )}
      {error && <p className="text-sm text-red-600">{error}</p>}
      {progress !== null && (
        <div className="h-2 w-full rounded bg-gray-100"><div className="h-2 rounded bg-green-500" style={{ width: `${progress}%` }} /></div>
      )}
      <button type="button" onClick={upload} disabled={busy || files.length === 0 || !!error}
        className="w-full rounded-full bg-green-600 py-3 text-sm font-bold text-white disabled:opacity-50">
        {progress !== null ? `جاري الرفع… ${progress}%` : "رفع الملفات"}
      </button>
    </div>
  );
}
