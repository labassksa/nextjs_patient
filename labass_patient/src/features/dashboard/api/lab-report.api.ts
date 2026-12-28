import { apiClient } from "@/lib/api/client";
import type { LabTestsReportResponse } from "../types/lab-report.types";

export async function getLabTestsReport(months: number): Promise<LabTestsReportResponse> {
  const { data } = await apiClient.get(`/admin/lab-tests/report?months=${months}`);
  return data;
}
