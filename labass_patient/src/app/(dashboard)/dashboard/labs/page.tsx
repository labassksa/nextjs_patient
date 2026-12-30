"use client";

import { useMemo, useState } from "react";
import { type ColumnDef } from "@tanstack/react-table";
import { useLabTestsReport } from "@/features/dashboard/hooks/use-lab-report";
import type { LabReportRow, LabSettlementStatus } from "@/features/dashboard/types/lab-report.types";
import { DataTable } from "@/features/dashboard/components/shared/data-table";
import { PageHeader } from "@/features/dashboard/components/shared/page-header";
import { KpiCard } from "@/features/dashboard/components/shared/kpi-card";
import { StatusBadge } from "@/features/dashboard/components/shared/status-badge";
import { SearchInput } from "@/features/dashboard/components/shared/search-input";
import { ErrorState } from "@/features/dashboard/components/shared/error-state";
import { CardsSkeleton } from "@/features/dashboard/components/shared/loading-skeleton";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { FlaskConical, Building2, ClipboardList, AlertCircle, Eye } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { LabPriceListTab } from "@/features/dashboard/components/labs/lab-price-list-tab";
import { LabOrdersTab } from "@/features/dashboard/components/labs/lab-orders-tab";

const MONTH_OPTIONS = [3, 6, 12] as const;

const monthLabel = (periodMonth: string) =>
  new Date(`${periodMonth}T00:00:00Z`).toLocaleDateString("en-US", { month: "short", year: "numeric", timeZone: "UTC" });

const money = (value: number, currency: string) =>
  `${Number(value).toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 2 })} ${currency}`;

function SettlementBadge({ status, daysLate }: { status: LabSettlementStatus; daysLate?: number }) {
  if (status === "none") return <span className="text-xs text-muted-foreground">no sheet</span>;
  return (
    <span className="inline-flex items-center gap-1.5">
      <StatusBadge status={status === "settled" ? "settled" : "open"} />
      {status === "open" && (daysLate ?? 0) > 0 && <span className="text-xs text-red-600">{daysLate}d late</span>}
    </span>
  );
}

export default function LabsPage() {
  const [months, setMonths] = useState<number>(12);
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const { data, isLoading, error, refetch } = useLabTestsReport(months);

  const report = data?.data;
  const currency = data?.currency ?? "SAR";
  const labs: LabReportRow[] = useMemo(() => report?.labs ?? [], [report]);
  const selected = labs.find((l) => l.organization.id === selectedId) ?? null;

  const columns: ColumnDef<LabReportRow>[] = [
    {
      id: "name",
      accessorFn: (row) => row.organization.name ?? "",
      header: "Laboratory",
      cell: ({ row }) => (
        <div>
          <div className="font-medium">{row.original.organization.name || `#${row.original.organization.id}`}</div>
          <div className="text-xs text-muted-foreground">{row.original.organization.city || "—"}</div>
        </div>
      ),
    },
    {
      id: "labTestsRequested",
      accessorFn: (row) => row.labTestsRequested,
      header: "Tests requested",
      cell: ({ row }) => <Badge variant={row.original.labTestsRequested > 0 ? "default" : "secondary"} className="font-mono">{row.original.labTestsRequested}</Badge>,
    },
    {
      id: "consultationsWithTests",
      accessorFn: (row) => row.consultationsWithTests,
      header: "Consultations",
      cell: ({ row }) => <span className="font-mono">{row.original.consultationsWithTests}</span>,
    },
    {
      id: "patients",
      accessorFn: (row) => row.patients,
      header: "Patients",
      cell: ({ row }) => <span className="font-mono">{row.original.patients}</span>,
    },
    {
      id: "paidThrough",
      accessorFn: (row) => row.paidThroughOrganization,
      header: "Paid by lab / by patient",
      cell: ({ row }) => (
        <span className="font-mono text-sm">{row.original.paidThroughOrganization} / {row.original.paidThroughLabass}</span>
      ),
    },
    {
      id: "settlement",
      accessorFn: (row) => (row.settlement.allSettled ? "settled" : "open"),
      header: "Payment",
      cell: ({ row }) => {
        const s = row.original.settlement;
        if (!s.lastSheet) return <span className="text-xs text-muted-foreground">no sheet yet</span>;
        return (
          <div className="flex flex-col gap-0.5">
            <span className="inline-flex items-center gap-1.5">
              <StatusBadge status={s.allSettled ? "settled" : "open"} />
              {!s.allSettled && <span className="text-xs text-muted-foreground">{s.openSheets} open</span>}
            </span>
            <span className="text-xs text-muted-foreground">last: {monthLabel(s.lastSheet.periodMonth)}</span>
          </div>
        );
      },
    },
    {
      id: "outstanding",
      accessorFn: (row) => row.settlement.outstanding,
      header: "Outstanding",
      cell: ({ row }) => (
        <span className={row.original.settlement.outstanding > 0 ? "font-semibold text-red-700" : "text-muted-foreground"}>
          {money(row.original.settlement.outstanding, currency)}
        </span>
      ),
    },
    {
      id: "actions",
      header: "",
      cell: ({ row }) => (
        <Button variant="ghost" size="sm" onClick={() => setSelectedId(row.original.organization.id)}>
          <Eye className="h-4 w-4 mr-1" /> Details
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Labs"
        description="Two business lines: laboratories that buy consultations from Labass (B2B), and lab tests ordered for our own program patients (B2C)"
      />

      <Tabs defaultValue="b2b" className="space-y-6">
        <TabsList>
          <TabsTrigger value="b2b">Labs as customers (B2B)</TabsTrigger>
          <TabsTrigger value="b2c">Patient lab orders (B2C)</TabsTrigger>
          <TabsTrigger value="prices">Price lists</TabsTrigger>
        </TabsList>

        <TabsContent value="b2c" className="space-y-6">
          <p className="text-sm text-muted-foreground">
            Women&apos;s health and sexual health patients on a package or a single visit. The doctor (or the admin) requests tests, the patient pays Labass, Labass sends the patient to a laboratory and pays that lab.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <Select value={String(months)} onValueChange={(v) => setMonths(Number(v))}>
              <SelectTrigger className="w-[160px]"><SelectValue /></SelectTrigger>
              <SelectContent>
                {MONTH_OPTIONS.map((m) => <SelectItem key={m} value={String(m)}>Last {m} months</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <LabOrdersTab months={months} />
        </TabsContent>

        <TabsContent value="prices" className="space-y-6">
          <LabPriceListTab />
        </TabsContent>

        <TabsContent value="b2b" className="space-y-6">
      <p className="text-sm text-muted-foreground">
        Laboratories buy pre-test and post-test consultations for their own customers and pay Labass monthly. Tests requested in those consultations are sent to the lab with the prescription; the settlement sheet says whether the lab has paid.
      </p>
      <div className="flex flex-wrap items-center gap-3">
        <Select value={String(months)} onValueChange={(v) => setMonths(Number(v))}>
          <SelectTrigger className="w-[160px]"><SelectValue /></SelectTrigger>
          <SelectContent>
            {MONTH_OPTIONS.map((m) => <SelectItem key={m} value={String(m)}>Last {m} months</SelectItem>)}
          </SelectContent>
        </Select>
        {report && <span className="text-sm text-muted-foreground">{monthLabel(report.period.from)} – {monthLabel(report.period.to)}</span>}
      </div>

      {error ? (
        <ErrorState message="Could not load the lab report" onRetry={() => refetch()} />
      ) : isLoading || !report ? (
        <CardsSkeleton count={4} />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <KpiCard title="Laboratories" value={report.totals.labs} icon={Building2} />
            <KpiCard title="Lab tests requested" value={report.totals.labTestsRequested} description={`${report.totals.consultationsWithTests} consultations`} icon={FlaskConical} />
            <KpiCard title="Open settlement sheets" value={report.totals.openSheets} icon={ClipboardList} />
            <KpiCard title="Outstanding from labs" value={money(report.totals.outstanding, currency)} icon={AlertCircle} />
          </div>

          <div className="flex items-center justify-between gap-3">
            <SearchInput placeholder="Search laboratories…" onChange={setSearch} className="max-w-sm" />
          </div>
          <DataTable columns={columns} data={labs} searchValue={search} emptyMessage="No laboratory organizations yet" exportFilename="lab-tests-report" />

          {selected && (
            <Card>
              <CardHeader className="flex flex-row items-start justify-between gap-3">
                <div>
                  <CardTitle className="text-lg">{selected.organization.name || `Lab #${selected.organization.id}`}</CardTitle>
                  <p className="text-sm text-muted-foreground mt-1">
                    {selected.organization.city || "—"}
                    {selected.organization.managerName ? ` · ${selected.organization.managerName}` : ""}
                    {selected.organization.phoneNumber ? <> · <span dir="ltr" className="font-mono">{selected.organization.phoneNumber}</span></> : null}
                  </p>
                </div>
                <Button variant="ghost" size="sm" onClick={() => setSelectedId(null)}>Close</Button>
              </CardHeader>
              <CardContent className="grid gap-6 lg:grid-cols-[2fr_1fr]">
                <div>
                  <h3 className="text-sm font-medium mb-2">By month</h3>
                  <div className="overflow-x-auto rounded-md border">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Month</TableHead>
                          <TableHead className="text-right">Tests</TableHead>
                          <TableHead className="text-right">Consultations</TableHead>
                          <TableHead className="text-right">Lab / patient paid</TableHead>
                          <TableHead>Sheet</TableHead>
                          <TableHead className="text-right">Due</TableHead>
                          <TableHead className="text-right">Received</TableHead>
                          <TableHead className="text-right">Outstanding</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {[...selected.months].reverse().map((m) => (
                          <TableRow key={m.periodMonth}>
                            <TableCell className="font-medium">{monthLabel(m.periodMonth)}</TableCell>
                            <TableCell className="text-right font-mono">{m.labTestsRequested}</TableCell>
                            <TableCell className="text-right font-mono">{m.consultationsWithTests}</TableCell>
                            <TableCell className="text-right font-mono">{m.paidThroughOrganization} / {m.paidThroughLabass}</TableCell>
                            <TableCell><SettlementBadge status={m.settlement.status} daysLate={m.settlement.daysLate} /></TableCell>
                            <TableCell className="text-right">{m.settlement.status === "none" ? "—" : money(m.settlement.amountDue, currency)}</TableCell>
                            <TableCell className="text-right">{m.settlement.status === "none" ? "—" : money(m.settlement.received, currency)}</TableCell>
                            <TableCell className={`text-right ${m.settlement.outstanding > 0 ? "font-semibold text-red-700" : ""}`}>
                              {m.settlement.status === "none" ? "—" : money(m.settlement.outstanding, currency)}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                  <p className="text-xs text-muted-foreground mt-2">
                    A sheet is generated after the month ends for consultations the lab pays for. Months with no sheet owe nothing yet.
                  </p>
                </div>
                <div>
                  <h3 className="text-sm font-medium mb-2">Tests requested ({selected.labTestsRequested})</h3>
                  {selected.tests.length === 0 ? (
                    <p className="text-sm text-muted-foreground">No lab tests requested in this period.</p>
                  ) : (
                    <div className="rounded-md border divide-y">
                      {selected.tests.map((t) => (
                        <div key={`${t.name}|${t.code ?? ""}`} className="flex items-center justify-between gap-3 px-3 py-2 text-sm">
                          <div className="min-w-0">
                            <div className="truncate">{t.name}</div>
                            {t.code && <div className="text-xs font-mono text-muted-foreground">{t.code}</div>}
                          </div>
                          <Badge variant="secondary" className="font-mono">{t.count}</Badge>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          )}
        </>
      )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
