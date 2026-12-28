/* GET /admin/lab-tests/report — lab tests requested per laboratory, with each month's
   settlement sheet so the admin sees whether that month is paid. */

export type LabSettlementStatus = "open" | "settled" | "none";

export interface LabMonthRow {
  periodMonth: string; // "YYYY-MM-01"
  labTestsRequested: number;
  consultationsWithTests: number;
  paidThroughLabass: number;
  paidThroughOrganization: number;
  settlement: {
    status: LabSettlementStatus;
    amountDue: number;
    received: number;
    outstanding: number;
    daysLate: number;
    settledAt: string | null;
  };
}

export interface LabReportRow {
  organization: { id: number; name: string | null; city: string | null; phoneNumber: string | null; managerName: string | null };
  labTestsRequested: number;
  consultationsWithTests: number;
  patients: number;
  paidThroughLabass: number;
  paidThroughOrganization: number;
  settlement: {
    allSettled: boolean;
    openSheets: number;
    outstanding: number;
    lastSheet: { periodMonth: string; status: "open" | "settled"; outstanding: number; daysLate: number } | null;
  };
  months: LabMonthRow[];
  tests: { name: string; code: string | null; count: number }[];
}

export interface LabTestsReport {
  period: { from: string; to: string; months: string[] };
  totals: { labs: number; labTestsRequested: number; consultationsWithTests: number; openSheets: number; outstanding: number };
  labs: LabReportRow[];
}

export interface LabTestsReportResponse {
  success: boolean;
  data: LabTestsReport;
  currency: string;
}
