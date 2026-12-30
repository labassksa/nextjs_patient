/* B2C lab orders (backend types/labOrderTypes.ts): tests a doctor or the admin asked a
   program / single-visit patient to take. Patient pays Labass; Labass pays the lab. */

export type LabOrderStatus = "awaiting_payment" | "paid" | "sent_to_lab" | "results_ready" | "completed" | "cancelled";
export type LabOrderPatientPayment = "due" | "paid" | "waived";
export type LabPayoutStatus = "unpaid" | "paid";

export interface LabOrderItem { id: number; labTestId: number | null; testName: string; code: string | null; price: number | string; labCost?: number | string | null; panelId?: number | null }

export interface LabOrderResultMeta { id: number; fileName: string; contentType: string; sizeBytes: number; uploadedAt: string }

export interface LabOrder {
  id: number;
  patientId: number;
  userId: number;
  subscriptionId: number | null;
  consultationId: number | null;
  program: string | null;
  requestedByRole: "doctor" | "admin";
  status: LabOrderStatus;
  patientAmount: number | string;
  patientPayment: LabOrderPatientPayment;
  patientPaidAt: string | null;
  patientPaymentReference: string | null;
  labId: number | null;
  labAmount: number | string | null;
  labPayout: LabPayoutStatus;
  labPaidAt: string | null;
  labPayoutReference: string | null;
  labPayoutNote: string | null;
  sentToLabAt: string | null;
  coveredByProgram?: boolean;
  homeCollection?: boolean;
  resultsReadyAt?: string | null;
  results?: LabOrderResultMeta[];
  notes: string | null;
  createdAt: string;
  items: LabOrderItem[];
  patient?: { id: number; user?: { firstName?: string; lastName?: string; phoneNumber?: string } } | null;
  lab?: { id: number; name: string | null; city: string | null } | null;
  subscription?: { id: number; bundle?: { type: string } } | null;
  consultation?: { id: number; doctor?: { user?: { firstName?: string; lastName?: string } } | null } | null;
}

export interface LabOrdersListResponse {
  success: boolean;
  data: { orders: LabOrder[]; total: number; page: number; limit: number; totalPages: number };
  currency: string;
}

export interface LabPayoutRow {
  lab: { id: number; name: string | null; city: string | null };
  orders: number;
  tests: number;
  awaitingPatientPayment: number;
  collectedFromPatients: number;
  owedToLab: number;
  paidToLab: number;
  outstandingToLab: number;
  ordersWithoutLabAmount: number;
}

export interface LabOrdersSummaryResponse {
  success: boolean;
  data: {
    period: { from: string };
    totals: { orders: number; tests: number; awaitingPatientPayment: number; unassigned: number; collectedFromPatients: number; owedToLab: number; paidToLab: number; outstandingToLab: number };
    labs: LabPayoutRow[];
  };
  currency: string;
}

export interface LabCatalogTest { id: number; testName: string; Code?: string | null; price: number | string | null; sample?: string }

export interface LabOrderFilters { status?: string; labId?: number; program?: string; patientPayment?: string; labPayout?: string; q?: string; page?: number; limit?: number }

export interface CreateLabOrderPayload { userId?: number; phoneNumber?: string; consultationId?: number; subscriptionId?: number; labTestIds: number[]; notes?: string; waivePatientPayment?: boolean }

export interface UpdateLabOrderPayload { labId?: number | null; labAmount?: number | null; status?: LabOrderStatus; patientPaid?: boolean; patientPaymentReference?: string; waivePatientPayment?: boolean; note?: string }

export interface RecordLabPayoutPayload { amount?: number | null; reference?: string; note?: string; paidAt?: string }

export interface LabSummaryRow { id: number; name: string | null; city: string | null; phoneNumber: string | null; hasHomeCollection: boolean }

export interface LabPanelTest { labTestId: number; testName: string; nameAr: string | null; code: string | null; patientPrice: number | string | null; sendOut: boolean }

export interface LabPanelRow { id: number; name: string; nameAr: string | null; program: string | null; total: number | string | null; available: boolean; tests: LabPanelTest[] }

export interface LabPriceListTest extends LabPanelTest { TAT?: string | null; sample?: string | null }
