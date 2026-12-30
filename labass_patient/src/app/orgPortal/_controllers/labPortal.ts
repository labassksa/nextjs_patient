import axios from "axios";

const API = process.env.NEXT_PUBLIC_API_URL;

export interface ResultMeta { id: number; fileName: string; contentType: string; sizeBytes: number; uploadedAt: string }
export interface LabPortalItem { testName: string; code: string | null; isService: boolean; sendOut: boolean; panel: { id: number; nameAr: string; name: string } | null }
export interface LabPortalOrder {
  id: number;
  status: string;
  createdAt: string;
  sentToLabAt: string | null;
  resultsReadyAt: string | null;
  program: string | null;
  homeCollection: boolean;
  doctorName: string | null;
  patient: { name: string | null; phoneNumber: string | null; nationalId: string | null; gender: string | null; dateOfBirth: string | null };
  items: LabPortalItem[];
  labAmount: number | null;
  results: ResultMeta[];
}

function auth() {
  const token = localStorage.getItem("labass_token");
  if (!token) throw new Error("يرجى تسجيل الدخول");
  return { Authorization: `Bearer ${token}` };
}

function fail(error: unknown, fallback: string): never {
  const message = axios.isAxiosError(error) ? (error.response?.data as { message?: string } | undefined)?.message : undefined;
  throw new Error(message || fallback);
}

export async function listLabOrders(params: { status?: string; q?: string; page?: number; limit?: number }) {
  try {
    const { data } = await axios.get(`${API}/lab/lab-orders`, { headers: auth(), params });
    return data.data as { orders: LabPortalOrder[]; total: number; page: number; totalPages: number };
  } catch (e) { fail(e, "تعذّر تحميل الطلبات"); }
}

export async function getLabSummary() {
  try {
    const { data } = await axios.get(`${API}/lab/lab-orders/summary`, { headers: auth() });
    return data.data as { awaitingResults: number; resultsReady: number };
  } catch (e) { fail(e, "تعذّر تحميل الملخص"); }
}

export async function getLabOrder(id: number) {
  try {
    const { data } = await axios.get(`${API}/lab/lab-orders/${id}`, { headers: auth() });
    return data.data as LabPortalOrder;
  } catch (e) { fail(e, "تعذّر تحميل الطلب"); }
}

export async function uploadLabResults(id: number, files: File[], onProgress?: (percent: number) => void) {
  const form = new FormData();
  files.forEach((f) => form.append("files", f));
  try {
    const { data } = await axios.post(`${API}/lab/lab-orders/${id}/results`, form, {
      headers: auth(),
      onUploadProgress: (e) => { if (onProgress && e.total) onProgress(Math.round((e.loaded / e.total) * 100)); },
    });
    return data.data as ResultMeta[];
  } catch (e) { fail(e, "تعذّر رفع الملفات"); }
}

export async function deleteLabResult(id: number, resultId: number) {
  try {
    await axios.delete(`${API}/lab/lab-orders/${id}/results/${resultId}`, { headers: auth() });
  } catch (e) { fail(e, "تعذّر حذف الملف"); }
}

export function labResultUrl(orderId: number, resultId: number): string {
  return `${API}/lab-orders/${orderId}/results/${resultId}`;
}
