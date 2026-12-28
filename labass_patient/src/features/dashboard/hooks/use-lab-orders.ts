import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "../constants/query-keys";
import { createLabOrder, getLabOrders, getLabOrdersSummary, recordLabPayout, searchLabCatalog, undoLabPayout, updateLabOrder } from "../api/lab-orders.api";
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
