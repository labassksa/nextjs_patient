import axios from "axios";

export interface ResultMeta { id: number; fileName: string; contentType: string; sizeBytes: number; uploadedAt: string }
export interface PatientLabOrder {
  id: number;
  status: string;
  patientAmount: number | string;
  patientPayment: "due" | "paid" | "waived";
  createdAt: string;
  program: string | null;
  coveredByProgram?: boolean;
  homeCollection?: boolean;
  homeCollectionAvailable?: boolean;
  doctorName?: string | null;
  lab?: { name: string | null; city: string | null; phoneNumber?: string | null } | null;
  items: { testName: string; code: string | null; price: number | string; isService?: boolean; panel?: { id: number; nameAr: string } | null }[];
  results?: ResultMeta[];
}

export async function setHomeCollection(orderId: number, enabled: boolean): Promise<PatientLabOrder> {
  const token = localStorage.getItem("labass_token");
  if (!token) throw new Error("يرجى تسجيل الدخول");
  try {
    const { data } = await axios.post(`${process.env.NEXT_PUBLIC_API_URL}/lab-orders/${orderId}/home-collection`, { enabled }, { headers: { Authorization: `Bearer ${token}` } });
    return data.data as PatientLabOrder;
  } catch (e) {
    const message = axios.isAxiosError(e) ? (e.response?.data as { message?: string } | undefined)?.message : undefined;
    throw new Error(message || "تعذّر تحديث السحب المنزلي");
  }
}
