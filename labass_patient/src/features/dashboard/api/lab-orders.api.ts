import { apiClient } from "@/lib/api/client";
import type { CreateLabOrderPayload, LabCatalogTest, LabOrder, LabOrderFilters, LabOrderResultMeta, LabOrdersListResponse, LabPanelRow, LabPriceListTest, LabSummaryRow, LabOrdersSummaryResponse, RecordLabPayoutPayload, UpdateLabOrderPayload } from "../types/lab-order.types";

export async function getLabOrders(filters: LabOrderFilters): Promise<LabOrdersListResponse> {
  const qs = new URLSearchParams();
  Object.entries(filters).forEach(([k, v]) => { if (v !== undefined && v !== null && v !== "") qs.set(k, String(v)); });
  const { data } = await apiClient.get(`/admin/lab-orders?${qs}`);
  return data;
}

export async function getLabOrdersSummary(months: number): Promise<LabOrdersSummaryResponse> {
  const { data } = await apiClient.get(`/admin/lab-orders/summary?months=${months}`);
  return data;
}

export async function searchLabCatalog(q: string): Promise<LabCatalogTest[]> {
  const { data } = await apiClient.get(`/lab-tests/catalog?q=${encodeURIComponent(q)}&limit=30`);
  return data.data;
}

export async function createLabOrder(payload: CreateLabOrderPayload): Promise<LabOrder> {
  const { data } = await apiClient.post("/lab-orders", payload);
  return data.data;
}

export async function updateLabOrder(id: number, payload: UpdateLabOrderPayload): Promise<LabOrder> {
  const { data } = await apiClient.patch(`/admin/lab-orders/${id}`, payload);
  return data.data;
}

export async function recordLabPayout(id: number, payload: RecordLabPayoutPayload): Promise<LabOrder> {
  const { data } = await apiClient.post(`/admin/lab-orders/${id}/lab-payout`, payload);
  return data.data;
}

export async function undoLabPayout(id: number): Promise<LabOrder> {
  const { data } = await apiClient.delete(`/admin/lab-orders/${id}/lab-payout`);
  return data.data;
}

export async function getLabOrderDetail(id: number): Promise<LabOrder> {
  const { data } = await apiClient.get(`/lab-orders/${id}`);
  return data.data;
}

export async function uploadLabOrderResults(id: number, files: File[]): Promise<LabOrderResultMeta[]> {
  const form = new FormData();
  files.forEach((f) => form.append("files", f));
  // axios drops the JSON default for FormData so the browser adds the multipart boundary
  const { data } = await apiClient.post(`/admin/lab-orders/${id}/results`, form, { headers: { "Content-Type": "multipart/form-data" } });
  return data.data;
}

export async function deleteLabOrderResult(id: number, resultId: number): Promise<void> {
  await apiClient.delete(`/admin/lab-orders/${id}/results/${resultId}`);
}

export async function downloadLabOrderResult(id: number, resultId: number): Promise<Blob> {
  const { data } = await apiClient.get(`/lab-orders/${id}/results/${resultId}`, { responseType: "blob" });
  return data;
}

export async function getPricedLabs(): Promise<LabSummaryRow[]> {
  const { data } = await apiClient.get("/lab-orders/labs");
  return data.data;
}

export async function getLabPanels(labId: number): Promise<LabPanelRow[]> {
  const { data } = await apiClient.get(`/labs/${labId}/panels`);
  return data.data;
}

export async function searchLabPriceList(labId: number, q: string): Promise<LabPriceListTest[]> {
  const { data } = await apiClient.get(`/labs/${labId}/catalog?q=${encodeURIComponent(q)}&limit=200`);
  return data.data;
}
