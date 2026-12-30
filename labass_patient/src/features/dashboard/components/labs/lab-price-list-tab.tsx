"use client";

import { Fragment, useEffect, useState } from "react";
import { useLabPanels, useLabPriceList, usePricedLabs } from "../../hooks/use-lab-orders";
import { ErrorState } from "../shared/error-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ChevronDown, ChevronRight } from "lucide-react";

const PROGRAM_LABEL: Record<string, string> = { womensHealth: "Women's health", sexualHealth: "Sexual health" };
const price = (v: number | string | null | undefined) =>
  v === null || v === undefined || v === "" ? "—" : `${Number(v).toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 2 })} SAR`;

export function LabPriceListTab() {
  const { data: labs, isLoading: loadingLabs, error: labsError, refetch } = usePricedLabs();
  const [labId, setLabId] = useState<number | null>(null);
  const [search, setSearch] = useState("");
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<number | null>(null);

  useEffect(() => {
    const t = setTimeout(() => setQ(search.trim()), 300);
    return () => clearTimeout(t);
  }, [search]);

  const panels = useLabPanels(labId);
  const tests = useLabPriceList(labId, q);

  return (
    <div className="space-y-6">
      <p className="text-sm text-muted-foreground">
        Read-only. Prices come from the lab&apos;s imported price sheet; re-run the import script to change them. Lab cost and margin are not exposed by the API yet.
      </p>

      {labsError ? (
        <ErrorState message="Could not load laboratories" onRetry={() => refetch()} />
      ) : (
        <Select value={labId === null ? "" : String(labId)} onValueChange={(v) => { setLabId(Number(v)); setOpen(null); }} disabled={loadingLabs}>
          <SelectTrigger className="w-[280px]"><SelectValue placeholder={loadingLabs ? "Loading…" : "Pick a laboratory"} /></SelectTrigger>
          <SelectContent>
            {(labs ?? []).map((l) => <SelectItem key={l.id} value={String(l.id)}>{l.name}{l.city ? ` · ${l.city}` : ""}</SelectItem>)}
          </SelectContent>
        </Select>
      )}

      {labId !== null && (
        <>
          <Card>
            <CardHeader><CardTitle className="text-base">Packages</CardTitle></CardHeader>
            <CardContent className="overflow-x-auto">
              {panels.error ? <ErrorState message="Could not load packages" onRetry={() => panels.refetch()} /> : panels.isLoading ? <p className="text-sm text-muted-foreground">Loading…</p> : (panels.data ?? []).length === 0 ? <p className="text-sm text-muted-foreground">No packages for this lab.</p> : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-8" />
                      <TableHead>Arabic name</TableHead>
                      <TableHead>English name</TableHead>
                      <TableHead>Program</TableHead>
                      <TableHead className="text-right">Tests</TableHead>
                      <TableHead className="text-right">Total</TableHead>
                      <TableHead>Availability</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {(panels.data ?? []).map((p) => (
                      <Fragment key={p.id}>
                        <TableRow className="cursor-pointer" onClick={() => setOpen(open === p.id ? null : p.id)}>
                          <TableCell>{open === p.id ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}</TableCell>
                          <TableCell dir="rtl" className="font-medium">{p.nameAr ?? "—"}</TableCell>
                          <TableCell>{p.name}</TableCell>
                          <TableCell>{p.program ? PROGRAM_LABEL[p.program] ?? p.program : "—"}</TableCell>
                          <TableCell className="text-right font-mono">{p.tests.length}</TableCell>
                          <TableCell className="text-right">{price(p.total)}</TableCell>
                          <TableCell><Badge variant={p.available ? "default" : "secondary"}>{p.available ? "Available" : "Unavailable"}</Badge></TableCell>
                        </TableRow>
                        {open === p.id && (
                          <TableRow>
                            <TableCell />
                            <TableCell colSpan={6}>
                              <div className="rounded-md border divide-y">
                                {p.tests.map((t) => (
                                  <div key={t.labTestId} className="flex items-center justify-between gap-3 px-3 py-2 text-sm">
                                    <span>{t.testName}{t.nameAr ? <span className="text-muted-foreground" dir="rtl"> · {t.nameAr}</span> : null}{t.code ? <span className="text-muted-foreground font-mono"> · {t.code}</span> : null}</span>
                                    <span className="flex items-center gap-2">{t.sendOut && <Badge variant="outline">Send-out</Badge>}<span className="font-mono">{price(t.patientPrice)}</span></span>
                                  </div>
                                ))}
                              </div>
                            </TableCell>
                          </TableRow>
                        )}
                      </Fragment>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-3">
              <CardTitle className="text-base">Tests</CardTitle>
              <Input placeholder="Search tests…" value={search} onChange={(e) => setSearch(e.target.value)} className="max-w-xs" />
            </CardHeader>
            <CardContent className="overflow-x-auto">
              {tests.error ? <ErrorState message="Could not load tests" onRetry={() => tests.refetch()} /> : tests.isLoading ? <p className="text-sm text-muted-foreground">Loading…</p> : (tests.data ?? []).length === 0 ? <p className="text-sm text-muted-foreground">No tests match.</p> : (
                <>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Test</TableHead>
                      <TableHead>Arabic name</TableHead>
                      <TableHead>Code</TableHead>
                      <TableHead className="text-right">Patient price</TableHead>
                      <TableHead>Send-out</TableHead>
                      <TableHead>TAT</TableHead>
                      <TableHead>Sample</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {(tests.data ?? []).map((t) => (
                      <TableRow key={t.labTestId}>
                        <TableCell className="font-medium">{t.testName}</TableCell>
                        <TableCell dir="rtl">{t.nameAr ?? "—"}</TableCell>
                        <TableCell className="font-mono text-xs">{t.code ?? "—"}</TableCell>
                        <TableCell className="text-right">{price(t.patientPrice)}</TableCell>
                        <TableCell>{t.sendOut ? <Badge variant="outline">Send-out</Badge> : <span className="text-muted-foreground">—</span>}</TableCell>
                        <TableCell>{t.TAT ?? "—"}</TableCell>
                        <TableCell>{t.sample ?? "—"}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
                {(tests.data ?? []).length === 200 && <p className="mt-2 text-xs text-muted-foreground">Showing the first 200 tests — search to narrow.</p>}
                </>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
