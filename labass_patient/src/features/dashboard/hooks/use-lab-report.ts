import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "../constants/query-keys";
import { getLabTestsReport } from "../api/lab-report.api";

export function useLabTestsReport(months: number) {
  return useQuery({
    queryKey: queryKeys.labs.report(months),
    queryFn: () => getLabTestsReport(months),
  });
}
