/* Opens a private lab result file: fetched with the bearer token, never via a public URL. */
export async function openLabResult(url: string, opts: { token?: string | null; fileName?: string } = {}): Promise<void> {
  const token = opts.token ?? (typeof window !== "undefined" ? localStorage.getItem("labass_token") : null);
  if (!token) throw new Error("يرجى تسجيل الدخول");
  const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
  if (!res.ok) throw new Error(res.status === 404 ? "الملف غير موجود" : "تعذّر تحميل الملف");
  const blob = await res.blob();
  const objectUrl = URL.createObjectURL(blob);
  const win = window.open(objectUrl, "_blank");
  if (!win) {
    const a = document.createElement("a");
    a.href = objectUrl;
    a.download = opts.fileName ?? "result";
    document.body.appendChild(a);
    a.click();
    a.remove();
  }
  setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000);
}
