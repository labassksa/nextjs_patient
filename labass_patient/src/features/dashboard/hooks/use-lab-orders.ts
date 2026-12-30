import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "../constants/query-keys";
import { createLabOrder, deleteLabOrderResult, getLabOrderDetail, getLabPanels, getLabOrders, getPricedLabs, searchLabPriceList, uploadLabOrderResults, getLabOrdersSummary, recordLabPayout, searchLabCatalog, undoLabPayout, updateLabOrder } from "../api/lab-orders.api";
import type { CreateLabOrderPayload, LabOrderFilters, RecordLabPayoutPayload, UpdateLabOrderPayload } from "../types/lab-order.types";

export function useLabOrders(filters: LabOrderFilters) {
  return useQuery({ queryKey: queryKeys.labs.orders(filters as unknown as Record<string, unknown>), queryFn: () => getLabOrders(filters) });
}

export function useLabOrdersSummary(months: number) {
  return useQuery({ queryKey: queryKeys.labs.ordersSummary(months), queryFn: () => getLabOrdersSummary(months) });
}

export function useLabCatalog(q: string, enabled = true) {
  return useQuery({ queryKey: queryKeys.labs.catalog(q), queryFn: () => searchLabCatalog(q), enabled });
}

function useInvalidateLabOrders() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: ["labs"] });
}

export function useCreateLabOrder() {
  const invalidate = useInvalidateLabOrders();
  return useMutation({ mutationFn: (p: CreateLabOrderPayload) => createLabOrder(p), onSuccess: invalidate });
}

export function useUpdateLabOrder() {
  const invalidate = useInvalidateLabOrders();
  return useMutation({ mutationFn: ({ id, payload }: { id: number; payload: UpdateLabOrderPayload }) => updateLabOrder(id, payload), onSuccess: invalidate });
}

export function useRecordLabPayout() {
  const invalidate = useInvalidateLabOrders();
  return useMutation({ mutationFn: ({ id, payload }: { id: number; payload: RecordLabPayoutPayload }) => recordLabPayout(id, payload), onSuccess: invalidate });
}

export function useUndoLabPayout() {
  const invalidate = useInvalidateLabOrders();
  return useMutation({ mutationFn: (id: number) => undoLabPayout(id), onSuccess: invalidate });
}

export function useLabOrderDetail(id: number) {
  return useQuery({ queryKey: queryKeys.labs.orderDetail(id), queryFn: () => getLabOrderDetail(id) });
}

export function useUploadLabOrderResults() {
  const invalidate = useInvalidateLabOrders();
  return useMutation({ mutationFn: ({ id, files }: { id: number; files: File[] }) => uploadLabOrderResults(id, files), onSuccess: invalidate });
}

export function useDeleteLabOrderResult() {
  const invalidate = useInvalidateLabOrders();
  return useMutation({ mutationFn: ({ id, resultId }: { id: number; resultId: number }) => deleteLabOrderResult(id, resultId), onSuccess: invalidate });
}

export function usePricedLabs() {
  return useQuery({ queryKey: queryKeys.labs.pricedLabs(), queryFn: getPricedLabs });
}

export function useLabPanels(labId: number | null) {
  return useQuery({ queryKey: queryKeys.labs.panels(labId ?? 0), queryFn: () => getLabPanels(labId as number), enabled: labId !== null });
}

export function useLabPriceList(labId: number | null, q: string) {
  return useQuery({ queryKey: queryKeys.labs.priceList(labId ?? 0, q), queryFn: () => searchLabPriceList(labId as number, q), enabled: labId !== null });
}
