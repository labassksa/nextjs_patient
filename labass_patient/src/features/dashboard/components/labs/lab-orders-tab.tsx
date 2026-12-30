"use client";

import { useMemo, useRef, useState } from "react";
import { type ColumnDef } from "@tanstack/react-table";
import { useLabOrders, useLabOrdersSummary, useUpdateLabOrder, useRecordLabPayout, useUndoLabPayout, useCreateLabOrder, useLabCatalog, useLabOrderDetail, useUploadLabOrderResults, useDeleteLabOrderResult } from "../../hooks/use-lab-orders";
import { downloadLabOrderResult } from "../../api/lab-orders.api";
import { fileSizeText, validateResultFiles } from "@/utils/labOrders";
import { useOrganizations } from "../../hooks/use-organizations";
import type { LabOrder, LabOrderStatus, LabCatalogTest } from "../../types/lab-order.types";
import { DataTable } from "../shared/data-table";
import { KpiCard } from "../shared/kpi-card";
import { StatusBadge } from "../shared/status-badge";
import { ErrorState } from "../shared/error-state";
import { CardsSkeleton } from "../shared/loading-skeleton";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { FlaskConical, Wallet, Banknote, AlertCircle, Plus, Eye } from "lucide-react";

const STATUS_LABEL: Record<LabOrderStatus, string> = {
  awaiting_payment: "Awaiting patient payment",
  paid: "Paid, pick a lab",
  sent_to_lab: "Sent to lab",
  results_ready: "Results ready",
  completed: "Completed",
  cancelled: "Cancelled",
};
const PROGRAM_LABEL: Record<string, string> = { womensHealth: "Women's health", sexualHealth: "Sexual health" };
const ALL = "all";

const money = (value: number | string | null | undefined, currency: string) =>
  value === null || value === undefined ? "—" : `${Number(value).toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 2 })} ${currency}`;
const patientName = (o: LabOrder) => [o.patient?.user?.firstName, o.patient?.user?.lastName].filter(Boolean).join(" ") || `Patient #${o.patientId}`;
const when = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }) : "—");

function PaymentBadge({ o }: { o: LabOrder }) {
  if (o.patientPayment === "paid") return <StatusBadge status="paid" />;
  if (o.patientPayment === "waived") return <StatusBadge status="waived" />;
  return <StatusBadge status="due" />;
}

export function LabOrdersTab({ months }: { months: number }) {
  const [status, setStatus] = useState<string>(ALL);
  const [program, setProgram] = useState<string>(ALL);
  const [labPayout, setLabPayout] = useState<string>(ALL);
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<LabOrder | null>(null);
  const [showRequest, setShowRequest] = useState(false);

  const filters = useMemo(() => ({
    status: status === ALL ? undefined : status,
    program: program === ALL ? undefined : program,
    labPayout: labPayout === ALL ? undefined : labPayout,
    q: q || undefined,
    page,
    limit: 50,
  }), [status, program, labPayout, q, page]);

  const { data: summary, isLoading: loadingSummary, error: summaryError, refetch: refetchSummary } = useLabOrdersSummary(months);
  const { data: list, isLoading: loadingList, error: listError, refetch: refetchList } = useLabOrders(filters);
  const currency = summary?.currency ?? list?.currency ?? "SAR";
  const orders = list?.data.orders ?? [];

  const columns: ColumnDef<LabOrder>[] = [
    { id: "id", accessorFn: (o) => o.id, header: "Order", cell: ({ row }) => <span className="font-mono text-xs">#{row.original.id}</span> },
    { id: "created", accessorFn: (o) => o.createdAt, header: "Requested", cell: ({ row }) => <span className="text-sm">{when(row.original.createdAt)}</span> },
    {
      id: "patient", accessorFn: (o) => patientName(o), header: "Patient",
      cell: ({ row }) => (
        <div>
          <div className="font-medium">{patientName(row.original)}</div>
          <div className="text-xs text-muted-foreground font-mono" dir="ltr">{row.original.patient?.user?.phoneNumber ?? ""}</div>
        </div>
      ),
    },
    {
      id: "program", accessorFn: (o) => o.program ?? "", header: "Program",
      cell: ({ row }) => (
        <div className="text-sm">
          {row.original.program ? PROGRAM_LABEL[row.original.program] ?? row.original.program : "—"}
          <div className="text-xs text-muted-foreground">{row.original.subscriptionId ? `package #${row.original.subscriptionId}` : row.original.consultationId ? `single visit #${row.original.consultationId}` : ""}</div>
        </div>
      ),
    },
    { id: "tests", accessorFn: (o) => o.items.length, header: "Tests", cell: ({ row }) => <Badge variant="secondary" className="font-mono">{row.original.items.length}</Badge> },
    { id: "status", accessorFn: (o) => o.status, header: "Status", cell: ({ row }) => <span className="text-sm">{STATUS_LABEL[row.original.status]}</span> },
    {
      id: "patientPayment", accessorFn: (o) => o.patientPayment, header: "Patient pays",
      cell: ({ row }) => <div className="flex flex-col gap-0.5"><PaymentBadge o={row.original} /><span className="text-xs text-muted-foreground">{money(row.original.patientAmount, currency)}</span></div>,
    },
    {
      id: "lab", accessorFn: (o) => o.lab?.name ?? "", header: "Lab",
      cell: ({ row }) => row.original.lab ? <div className="text-sm">{row.original.lab.name}<div className="text-xs text-muted-foreground">{row.original.lab.city}</div></div> : <span className="text-xs text-muted-foreground">unassigned</span>,
    },
    {
      id: "labPayout", accessorFn: (o) => o.labPayout, header: "Labass pays lab",
      cell: ({ row }) => (
        <div className="flex flex-col gap-0.5">
          {row.original.labAmount === null ? <span className="text-xs text-muted-foreground">amount not set</span> : <StatusBadge status={row.original.labPayout === "paid" ? "settled" : "unpaid"} />}
          <span className="text-xs text-muted-foreground">{money(row.original.labAmount, currency)}</span>
        </div>
      ),
    },
    { id: "actions", header: "", cell: ({ row }) => <Button variant="ghost" size="sm" onClick={() => setSelected(row.original)}><Eye className="h-4 w-4 mr-1" /> Manage</Button> },
  ];

  return (
    <div className="space-y-6">
      {summaryError ? (
        <ErrorState message="Could not load the lab orders summary" onRetry={() => refetchSummary()} />
      ) : loadingSummary || !summary ? (
        <CardsSkeleton count={4} />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <KpiCard title="Lab orders" value={summary.data.totals.orders} description={`${summary.data.totals.tests} tests · ${summary.data.totals.awaitingPatientPayment} awaiting patient payment`} icon={FlaskConical} />
            <KpiCard title="Collected from patients" value={money(summary.data.totals.collectedFromPatients, currency)} icon={Wallet} />
            <KpiCard title="Paid to labs" value={money(summary.data.totals.paidToLab, currency)} description={`of ${money(summary.data.totals.owedToLab, currency)} owed`} icon={Banknote} />
            <KpiCard title="Still owed to labs" value={money(summary.data.totals.outstandingToLab, currency)} description={`${summary.data.totals.unassigned} orders without a lab`} icon={AlertCircle} />
          </div>

          <Card>
            <CardHeader><CardTitle className="text-base">Per laboratory: what Labass owes and has paid</CardTitle></CardHeader>
            <CardContent className="overflow-x-auto">
              {summary.data.labs.filter((l) => l.orders > 0).length === 0 ? (
                <p className="text-sm text-muted-foreground">No orders assigned to a laboratory in this period.</p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Laboratory</TableHead>
                      <TableHead className="text-right">Orders</TableHead>
                      <TableHead className="text-right">Tests</TableHead>
                      <TableHead className="text-right">Collected from patients</TableHead>
                      <TableHead className="text-right">Owed to lab</TableHead>
                      <TableHead className="text-right">Paid to lab</TableHead>
                      <TableHead className="text-right">Outstanding</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {summary.data.labs.filter((l) => l.orders > 0).map((l) => (
                      <TableRow key={l.lab.id}>
                        <TableCell><div className="font-medium">{l.lab.name ?? `#${l.lab.id}`}</div><div className="text-xs text-muted-foreground">{l.lab.city ?? ""}{l.ordersWithoutLabAmount ? ` · ${l.ordersWithoutLabAmount} without lab amount` : ""}</div></TableCell>
                        <TableCell className="text-right font-mono">{l.orders}</TableCell>
                        <TableCell className="text-right font-mono">{l.tests}</TableCell>
                        <TableCell className="text-right">{money(l.collectedFromPatients, currency)}</TableCell>
                        <TableCell className="text-right">{money(l.owedToLab, currency)}</TableCell>
                        <TableCell className="text-right">{money(l.paidToLab, currency)}</TableCell>
                        <TableCell className={`text-right ${l.outstandingToLab > 0 ? "font-semibold text-red-700" : "text-muted-foreground"}`}>{money(l.outstandingToLab, currency)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <Input placeholder="Search patient name / phone / order #" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} className="max-w-xs" />
        <Select value={status} onValueChange={(v) => { setStatus(v); setPage(1); }}>
          <SelectTrigger className="w-[210px]"><SelectValue placeholder="Status" /></SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>All statuses</SelectItem>
            {(Object.keys(STATUS_LABEL) as LabOrderStatus[]).map((s) => <SelectItem key={s} value={s}>{STATUS_LABEL[s]}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={program} onValueChange={(v) => { setProgram(v); setPage(1); }}>
          <SelectTrigger className="w-[170px]"><SelectValue placeholder="Program" /></SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>All programs</SelectItem>
            {Object.entries(PROGRAM_LABEL).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={labPayout} onValueChange={(v) => { setLabPayout(v); setPage(1); }}>
          <SelectTrigger className="w-[180px]"><SelectValue placeholder="Lab payout" /></SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>Any lab payout</SelectItem>
            <SelectItem value="unpaid">Lab not paid yet</SelectItem>
            <SelectItem value="paid">Lab paid</SelectItem>
          </SelectContent>
        </Select>
        <div className="ml-auto">
          <Button onClick={() => setShowRequest(true)}><Plus className="h-4 w-4 mr-1" /> Request tests for a patient</Button>
        </div>
      </div>

      {listError ? (
        <ErrorState message="Could not load lab orders" onRetry={() => refetchList()} />
      ) : (
        <>
          <DataTable columns={columns} data={orders} isLoading={loadingList} emptyMessage="No lab orders match these filters" pageSize={50} exportFilename="lab-orders" />
          {list && list.data.totalPages > 1 && (
            <div className="flex items-center justify-end gap-2 text-sm">
              <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Previous</Button>
              <span>Page {list.data.page} of {list.data.totalPages}</span>
              <Button variant="outline" size="sm" disabled={page >= list.data.totalPages} onClick={() => setPage((p) => p + 1)}>Next</Button>
            </div>
          )}
        </>
      )}

      {selected && <ManageOrderDialog order={orders.find((o) => o.id === selected.id) ?? selected} currency={currency} onClose={() => setSelected(null)} />}
      {showRequest && <RequestTestsDialog currency={currency} onClose={() => setShowRequest(false)} />}
    </div>
  );
}

/* ───────────── manage one order ───────────── */

function ManageOrderDialog({ order, currency, onClose }: { order: LabOrder; currency: string; onClose: () => void }) {
  const { data: organizations } = useOrganizations();
  const labs = useMemo(() => (Array.isArray(organizations) ? organizations : []).filter((o) => (o.type ?? "").toLowerCase() === "laboratory"), [organizations]);
  const update = useUpdateLabOrder();
  const payout = useRecordLabPayout();
  const undo = useUndoLabPayout();

  const [labId, setLabId] = useState<string>(order.labId ? String(order.labId) : "");
  const [labAmount, setLabAmount] = useState<string>(order.labAmount === null ? "" : String(order.labAmount));
  const [payoutRef, setPayoutRef] = useState("");
  const [payoutNote, setPayoutNote] = useState("");
  const [payoutDate, setPayoutDate] = useState("");
  const [manualRef, setManualRef] = useState("");
  const [err, setErr] = useState<string | null>(null);

  const run = async (fn: () => Promise<unknown>) => {
    setErr(null);
    try { await fn(); } catch (e: any) { setErr(e?.response?.data?.message || e?.message || "Request failed"); }
  };
  const busy = update.isPending || payout.isPending || undo.isPending;
  const nextStatuses: LabOrderStatus[] =
    order.status === "paid" ? ["sent_to_lab", "cancelled"]
    : order.status === "sent_to_lab" ? ["results_ready", "completed", "cancelled"]
    : order.status === "results_ready" ? ["completed"]
    : order.status === "awaiting_payment" ? ["cancelled"]
    : [];

  return (
    <Dialog open onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Lab order #{order.id} · {patientName(order)}</DialogTitle>
        </DialogHeader>
        <div className="space-y-5 text-sm">
          <div className="grid grid-cols-2 gap-3">
            <div><div className="text-xs text-muted-foreground">Program</div><div>{order.program ? PROGRAM_LABEL[order.program] ?? order.program : "—"}{order.subscriptionId ? ` · package #${order.subscriptionId}` : order.consultationId ? ` · visit #${order.consultationId}` : ""}</div></div>
            <div><div className="text-xs text-muted-foreground">Requested by</div><div className="capitalize">{order.requestedByRole}{order.consultation?.doctor?.user ? ` · Dr. ${[order.consultation.doctor.user.firstName, order.consultation.doctor.user.lastName].filter(Boolean).join(" ")}` : ""} · {when(order.createdAt)}</div></div>
            <div><div className="text-xs text-muted-foreground">Status</div><div>{STATUS_LABEL[order.status]}</div></div>
            <div><div className="text-xs text-muted-foreground">Patient phone</div><div className="font-mono" dir="ltr">{order.patient?.user?.phoneNumber ?? "—"}</div></div>
          </div>

          <div className="rounded-md border divide-y">
            {order.items.map((it) => (
              <div key={it.id} className="flex items-center justify-between px-3 py-2"><span>{it.testName}{it.code ? <span className="text-muted-foreground"> · {it.code}</span> : null}</span><span className="font-mono">{money(it.price, currency)}</span></div>
            ))}
            <div className="flex items-center justify-between px-3 py-2 font-semibold"><span>Patient pays Labass</span><span>{money(order.patientAmount, currency)}</span></div>
          </div>

          {/* patient payment */}
          <section className="rounded-md border p-3 space-y-2">
            <div className="flex items-center justify-between"><h4 className="font-medium">Patient payment</h4><PaymentBadge o={order} /></div>
            {order.patientPayment === "due" && order.status !== "cancelled" ? (
              <div className="flex flex-wrap items-end gap-2">
                <div className="grow"><Label className="text-xs">Reference (cash, transfer…)</Label><Input value={manualRef} onChange={(e) => setManualRef(e.target.value)} placeholder="e.g. bank transfer 1234" /></div>
                <Button size="sm" disabled={busy} onClick={() => run(() => update.mutateAsync({ id: order.id, payload: { patientPaid: true, patientPaymentReference: manualRef } }))}>Mark paid</Button>
                <Button size="sm" variant="outline" disabled={busy} onClick={() => run(() => update.mutateAsync({ id: order.id, payload: { waivePatientPayment: true, note: "Covered by package" } }))}>Covered by package</Button>
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">{order.patientPaidAt ? `${when(order.patientPaidAt)} · ${order.patientPaymentReference ?? ""}` : "—"}</p>
            )}
          </section>

          {/* lab + payout */}
          <section className="rounded-md border p-3 space-y-3">
            <h4 className="font-medium">Laboratory and Labass payout</h4>
            <div className="grid grid-cols-1 sm:grid-cols-[1fr_160px_auto] gap-2 items-end">
              <div>
                <Label className="text-xs">Performing lab</Label>
                <Select value={labId} onValueChange={setLabId} disabled={order.status === "cancelled"}>
                  <SelectTrigger><SelectValue placeholder="Pick a laboratory" /></SelectTrigger>
                  <SelectContent>{labs.map((l) => <SelectItem key={l.id} value={String(l.id)}>{l.name}{l.city ? ` · ${l.city}` : ""}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div><Label className="text-xs">Lab charges Labass ({currency})</Label><Input inputMode="decimal" value={labAmount} onChange={(e) => setLabAmount(e.target.value)} placeholder="0.00" disabled={order.status === "cancelled"} /></div>
              <Button size="sm" disabled={busy || order.status === "cancelled"} onClick={() => run(() => update.mutateAsync({ id: order.id, payload: { labId: labId ? Number(labId) : null, labAmount: labAmount === "" ? null : Number(labAmount) } }))}>Save</Button>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs text-muted-foreground">Payout</span>
              {order.labAmount === null ? <span className="text-xs text-muted-foreground">set the lab amount first</span> : <StatusBadge status={order.labPayout === "paid" ? "settled" : "unpaid"} />}
            </div>
            {order.labPayout === "paid" ? (
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>Paid {when(order.labPaidAt)}{order.labPayoutReference ? ` · ${order.labPayoutReference}` : ""}{order.labPayoutNote ? ` · ${order.labPayoutNote}` : ""}</span>
                <Button size="sm" variant="ghost" disabled={busy} onClick={() => run(() => undo.mutateAsync(order.id))}>Undo</Button>
              </div>
            ) : order.labId && order.status !== "cancelled" ? (
              <div className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_150px_auto] gap-2 items-end">
                <div><Label className="text-xs">Transfer reference</Label><Input value={payoutRef} onChange={(e) => setPayoutRef(e.target.value)} /></div>
                <div><Label className="text-xs">Note</Label><Input value={payoutNote} onChange={(e) => setPayoutNote(e.target.value)} /></div>
                <div><Label className="text-xs">Paid on</Label><Input type="date" value={payoutDate} onChange={(e) => setPayoutDate(e.target.value)} /></div>
                <Button size="sm" disabled={busy || (labAmount === "" && order.labAmount === null)} onClick={() => run(() => payout.mutateAsync({ id: order.id, payload: { amount: labAmount === "" ? undefined : Number(labAmount), reference: payoutRef, note: payoutNote, paidAt: payoutDate || undefined } }))}>Record payout to lab</Button>
              </div>
            ) : null}
          </section>

          <ResultsSection order={order} />

          {nextStatuses.length > 0 && (
            <section className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-muted-foreground">Move to:</span>
              {nextStatuses.map((s) => (
                <Button key={s} size="sm" variant={s === "cancelled" ? "destructive" : "outline"} disabled={busy || (s === "sent_to_lab" && !order.labId)} onClick={() => run(() => update.mutateAsync({ id: order.id, payload: { status: s } }))}>{STATUS_LABEL[s]}</Button>
              ))}
              {!order.labId && order.status === "paid" && <span className="text-xs text-muted-foreground">pick a lab before sending</span>}
            </section>
          )}

          {order.notes && <p className="text-xs text-muted-foreground whitespace-pre-line">{order.notes}</p>}
          {err && <p className="text-sm text-red-700">{err}</p>}
        </div>
        <DialogFooter><Button variant="outline" onClick={onClose}>Close</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/* ───────────── result files ───────────── */

function ResultsSection({ order }: { order: LabOrder }) {
  const { data: detail, isLoading, error: loadError } = useLabOrderDetail(order.id);
  const upload = useUploadLabOrderResults();
  const del = useDeleteLabOrderResult();
  const inputRef = useRef<HTMLInputElement>(null);
  const [files, setFiles] = useState<File[]>([]);
  const [err, setErr] = useState<string | null>(null);

  const results = detail?.results ?? order.results ?? [];
  const resultsReadyAt = detail?.resultsReadyAt ?? order.resultsReadyAt;
  const canUpload = order.status === "sent_to_lab" || order.status === "results_ready";
  const canDelete = order.status === "sent_to_lab" || order.status === "results_ready";
  const fail = (e: any) => setErr(e?.response?.data?.message || e?.message || "Request failed");

  const open = async (resultId: number, fileName: string) => {
    setErr(null);
    try {
      const blob = await downloadLabOrderResult(order.id, resultId);
      const url = URL.createObjectURL(blob);
      if (!window.open(url, "_blank")) {
        const a = document.createElement("a");
        a.href = url;
        a.download = fileName;
        document.body.appendChild(a);
        a.click();
        a.remove();
      }
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch (e: any) {
      const data = e?.response?.data;
      if (data instanceof Blob) {
        try {
          const msg = JSON.parse(await data.text())?.message;
          if (msg) { setErr(String(msg)); return; }
        } catch { /* fall through to generic */ }
        setErr("Could not open the result file.");
        return;
      }
      fail(e);
    }
  };

  const remove = async (resultId: number, name: string) => {
    if (!window.confirm(`Delete ${name}?`)) return;
    setErr(null);
    try { await del.mutateAsync({ id: order.id, resultId }); } catch (e) { fail(e); }
  };

  const send = async () => {
    setErr(null);
    const check = validateResultFiles(files);
    if (!check.ok) { setErr(check.error); return; }
    try {
      await upload.mutateAsync({ id: order.id, files });
      setFiles([]);
      if (inputRef.current) inputRef.current.value = "";
    } catch (e) { fail(e); }
  };

  return (
    <section className="rounded-md border p-3 space-y-3">
      <div className="flex items-center justify-between">
        <h4 className="font-medium">Results</h4>
        {resultsReadyAt && <span className="text-xs text-muted-foreground">Ready since {when(resultsReadyAt)}</span>}
      </div>
      {isLoading ? <p className="text-xs text-muted-foreground">Loading…</p> : loadError ? <p className="text-xs text-red-700">Could not load result files.</p> : results.length === 0 ? (
        <p className="text-xs text-muted-foreground">No result files yet.</p>
      ) : (
        <div className="rounded-md border divide-y">
          {results.map((r) => (
            <div key={r.id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2">
              <div className="min-w-0">
                <div className="truncate">{r.fileName}</div>
                <div className="text-xs text-muted-foreground">{fileSizeText(r.sizeBytes)} · {when(r.uploadedAt)}</div>
              </div>
              <div className="flex gap-1">
                <Button size="sm" variant="outline" onClick={() => open(r.id, r.fileName)}>Open</Button>
                <Button size="sm" variant="ghost" className="text-red-700" disabled={!canDelete || del.isPending} onClick={() => remove(r.id, r.fileName)}>Delete</Button>
              </div>
            </div>
          ))}
        </div>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <Input ref={inputRef} type="file" multiple accept="application/pdf,image/jpeg,image/png" className="max-w-xs" disabled={!canUpload || upload.isPending} onChange={(e) => { setFiles(Array.from(e.target.files ?? [])); setErr(null); }} />
        <Button size="sm" disabled={!canUpload || upload.isPending || files.length === 0} onClick={send}>{upload.isPending ? "Uploading…" : "Upload"}</Button>
      </div>
      {!canUpload && <p className="text-xs text-muted-foreground">Results can be uploaded once the order is sent to the lab.</p>}
      {err && <p className="text-sm text-red-700">{err}</p>}
    </section>
  );
}

/* ───────────── admin requests tests for a patient ───────────── */

function RequestTestsDialog({ currency, onClose }: { currency: string; onClose: () => void }) {
  const [phone, setPhone] = useState("");
  const [consultationId, setConsultationId] = useState("");
  const [subscriptionId, setSubscriptionId] = useState("");
  const [notes, setNotes] = useState("");
  const [covered, setCovered] = useState(false);
  const [search, setSearch] = useState("");
  const [picked, setPicked] = useState<LabCatalogTest[]>([]);
  const [err, setErr] = useState<string | null>(null);
  const [done, setDone] = useState<LabOrder | null>(null);
  const { data: catalog, isFetching } = useLabCatalog(search, search.trim().length >= 2);
  const create = useCreateLabOrder();

  const total = picked.reduce((s, t) => s + Number(t.price ?? 0), 0);
  const toggle = (t: LabCatalogTest) => setPicked((p) => (p.some((x) => x.id === t.id) ? p.filter((x) => x.id !== t.id) : [...p, t]));

  const submit = async () => {
    setErr(null);
    if (!phone.trim() && !consultationId.trim()) { setErr("Enter the patient's phone number or a consultation id."); return; }
    if (picked.length === 0) { setErr("Pick at least one test."); return; }
    try {
      const order = await create.mutateAsync({
        phoneNumber: phone.trim() || undefined,
        consultationId: consultationId.trim() ? Number(consultationId) : undefined,
        subscriptionId: subscriptionId.trim() ? Number(subscriptionId) : undefined,
        labTestIds: picked.map((t) => t.id),
        notes: notes.trim() || undefined,
        waivePatientPayment: covered,
      });
      setDone(order);
    } catch (e: any) { setErr(e?.response?.data?.message || e?.message || "Request failed"); }
  };

  return (
    <Dialog open onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader><DialogTitle>Request lab tests for a patient</DialogTitle></DialogHeader>
        {done ? (
          <div className="space-y-3 text-sm">
            <p>Order <b>#{done.id}</b> created for {patientName(done)}. {done.patientPayment === "due" ? `The patient was sent a WhatsApp with the ${money(done.patientAmount, currency)} payment link.` : "No patient payment needed; assign a lab from the order."}</p>
            <DialogFooter><Button onClick={onClose}>Done</Button></DialogFooter>
          </div>
        ) : (
          <div className="space-y-4 text-sm">
            <p className="text-xs text-muted-foreground">For B2C program patients (women&apos;s health, sexual health) or single visits. Lab customers&apos; consultations (B2B) are not ordered here: their tests go to the lab with the prescription.</p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <div><Label className="text-xs">Patient phone</Label><Input dir="ltr" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+9665XXXXXXXX" /></div>
              <div><Label className="text-xs">Consultation id (optional)</Label><Input value={consultationId} onChange={(e) => setConsultationId(e.target.value.replace(/\D/g, ""))} /></div>
              <div><Label className="text-xs">Package / subscription id (optional)</Label><Input value={subscriptionId} onChange={(e) => setSubscriptionId(e.target.value.replace(/\D/g, ""))} /></div>
            </div>
            <div>
              <Label className="text-xs">Find tests</Label>
              <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Type at least 2 letters: CBC, vitamin, TSH…" />
              {search.trim().length >= 2 && (
                <div className="mt-2 max-h-48 overflow-y-auto rounded-md border divide-y">
                  {isFetching && !catalog ? <div className="p-2 text-xs text-muted-foreground">Searching…</div> : (catalog ?? []).length === 0 ? <div className="p-2 text-xs text-muted-foreground">No tests match.</div> : (catalog ?? []).map((t) => {
                    const on = picked.some((x) => x.id === t.id);
                    return (
                      <button key={t.id} type="button" onClick={() => toggle(t)} className={`w-full flex items-center justify-between px-3 py-2 text-left hover:bg-muted ${on ? "bg-muted" : ""}`}>
                        <span>{t.testName}{t.Code ? <span className="text-muted-foreground"> · {t.Code}</span> : null}</span>
                        <span className="font-mono text-xs">{money(t.price, currency)}{on ? " ✓" : ""}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
            {picked.length > 0 && (
              <div className="rounded-md border divide-y">
                {picked.map((t) => (
                  <div key={t.id} className="flex items-center justify-between px-3 py-2"><span>{t.testName}</span><span className="flex items-center gap-3"><span className="font-mono text-xs">{money(t.price, currency)}</span><button type="button" className="text-xs text-red-700" onClick={() => toggle(t)}>remove</button></span></div>
                ))}
                <div className="flex items-center justify-between px-3 py-2 font-semibold"><span>Patient pays</span><span>{covered ? "covered by package" : money(total, currency)}</span></div>
              </div>
            )}
            <div className="flex items-center gap-2"><Checkbox id="covered" checked={covered} onCheckedChange={(v) => setCovered(v === true)} /><Label htmlFor="covered" className="text-sm">Covered by the package (no patient payment)</Label></div>
            <div><Label className="text-xs">Note to the file (optional)</Label><Input value={notes} onChange={(e) => setNotes(e.target.value)} /></div>
            {err && <p className="text-sm text-red-700">{err}</p>}
            <DialogFooter>
              <Button variant="outline" onClick={onClose}>Cancel</Button>
              <Button disabled={create.isPending} onClick={submit}>{create.isPending ? "Creating…" : "Create order and notify patient"}</Button>
            </DialogFooter>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
