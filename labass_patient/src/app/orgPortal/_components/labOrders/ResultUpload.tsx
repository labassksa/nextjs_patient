"use client";
import React, { useRef, useState } from "react";
import { fileSizeText, validateResultFiles } from "@/utils/labOrders";
import { uploadLabResults } from "../../_controllers/labPortal";

const ACCEPT = "application/pdf,image/jpeg,image/png";
const meta = (files: File[]) => files.map((f) => ({ name: f.name, type: f.type, size: f.size }));
const sig = (f: File) => `${f.name}|${f.size}|${f.lastModified}`;

export default function ResultUpload({ orderId, disabled, onUploaded }: { orderId: number; disabled: boolean; onUploaded: () => void }) {
  const cameraInput = useRef<HTMLInputElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const [files, setFiles] = useState<File[]>([]);
  const [requestError, setRequestError] = useState<string | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const busy = disabled || progress !== null;
  const validationError = files.length ? validateResultFiles(meta(files)).error : null;

  const pick = (list: FileList | null) => {
    const picked = Array.from(list ?? []);
    setRequestError(null);
    setFiles((cur) => {
      const seen = new Set(cur.map(sig));
      const fresh = picked.filter((f) => { const k = sig(f); if (seen.has(k)) return false; seen.add(k); return true; });
      return [...cur, ...fresh];
    });
  };

  const remove = (i: number) => { setRequestError(null); setFiles((cur) => cur.filter((_, idx) => idx !== i)); };

  const upload = async () => {
    const check = validateResultFiles(meta(files));
    if (!check.ok) return;
    setRequestError(null);
    setProgress(0);
    try {
      await uploadLabResults(orderId, files, setProgress);
      setFiles([]);
      onUploaded();
    } catch (e) {
      setRequestError(e instanceof Error ? e.message : "تعذّر رفع الملفات");
    } finally {
      setProgress(null);
    }
  };

  const onChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    pick(e.target.files);
    e.target.value = "";
  };

  return (
    <div className="rounded-2xl border border-dashed border-gray-300 p-4 space-y-3" dir="rtl">
      <p className="text-sm font-bold">رفع النتائج</p>
      <p className="text-xs text-gray-500">PDF أو صورة (JPG/PNG)، حتى ٥ ملفات، ١٠ ميجابايت لكل ملف. يمكنك التصوير بالكاميرا مباشرة.</p>
      {/* Two inputs: iOS can't pick existing files from an input with `capture`. */}
      <input ref={cameraInput} type="file" multiple accept={ACCEPT} capture="environment" className="hidden" disabled={busy} onChange={onChange} />
      <input ref={fileInput} type="file" multiple accept={ACCEPT} className="hidden" disabled={busy} onChange={onChange} />
      <div className="flex gap-2">
        <button type="button" disabled={busy} onClick={() => cameraInput.current?.click()}
          className="flex-1 rounded-full border border-gray-300 py-2 text-sm disabled:opacity-50">📷 تصوير بالكاميرا</button>
        <button type="button" disabled={busy} onClick={() => fileInput.current?.click()}
          className="flex-1 rounded-full border border-gray-300 py-2 text-sm disabled:opacity-50">📁 اختيار ملف</button>
      </div>
      {files.length > 0 && (
        <>
          <p className="text-xs font-bold">{files.length} ملفات مختارة</p>
          <ul className="text-xs text-gray-700 space-y-1">
            {files.map((f, i) => (
              <li key={sig(f) + i} className="flex items-center justify-between gap-2">
                <span className="break-all">{f.name} · {fileSizeText(f.size)}</span>
                <button type="button" aria-label="إزالة" disabled={busy} onClick={() => remove(i)} className="text-lg leading-none px-2 text-red-600">×</button>
              </li>
            ))}
          </ul>
        </>
      )}
      {(validationError || requestError) && <p className="text-sm text-red-600">{validationError ?? requestError}</p>}
      {progress !== null && (
        <div className="h-2 w-full rounded bg-gray-100"><div className="h-2 rounded bg-green-500" style={{ width: `${progress}%` }} /></div>
      )}
      <button type="button" onClick={upload} disabled={busy || files.length === 0 || !!validationError}
        className="w-full rounded-full bg-green-600 py-3 text-sm font-bold text-white disabled:opacity-50">
        {progress !== null ? `جاري الرفع… ${progress}%` : "رفع الملفات"}
      </button>
    </div>
  );
}
