import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import type { SafetyReport } from "@shared/schema";
import { Card, CardContent } from "@/components/ui/card";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";

export default function AdminSafetyReports() {
  const [selected, setSelected] = useState<SafetyReport | null>(null);

  const { data: reports, isLoading } = useQuery<SafetyReport[]>({
    queryKey: ["/api/admin/safety-reports"],
  });

  return (
    <div className="p-6 space-y-6">
      <h1 className="text-2xl font-bold">Safety Reports</h1>

      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-6 space-y-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-10 w-full" />
              ))}
            </div>
          ) : (
            <Table data-testid="table-safety-reports">
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Country</TableHead>
                  <TableHead>Medicine</TableHead>
                  <TableHead>Date</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {reports?.map((r) => (
                  <TableRow
                    key={r.id}
                    className="cursor-pointer"
                    onClick={() => setSelected(r)}
                    data-testid={`row-safety-report-${r.id}`}
                  >
                    <TableCell>{r.firstName}</TableCell>
                    <TableCell>{r.country}</TableCell>
                    <TableCell>{r.medicineName ?? "—"}</TableCell>
                    <TableCell>
                      {r.createdAt
                        ? new Date(r.createdAt).toLocaleDateString()
                        : "—"}
                    </TableCell>
                  </TableRow>
                ))}
                {reports?.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={4} className="text-center text-muted-foreground py-8">
                      No safety reports yet.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Dialog open={!!selected} onOpenChange={(open) => !open && setSelected(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Safety Report Details</DialogTitle>
          </DialogHeader>
          {selected && (
            <div className="space-y-3">
              <div>
                <span className="text-sm text-muted-foreground">Name:</span>
                <p data-testid="text-report-name">{selected.firstName}</p>
              </div>
              <div>
                <span className="text-sm text-muted-foreground">Country:</span>
                <p data-testid="text-report-country">{selected.country}</p>
              </div>
              <div>
                <span className="text-sm text-muted-foreground">Email:</span>
                <p data-testid="text-report-email">{selected.email}</p>
              </div>
              <div>
                <span className="text-sm text-muted-foreground">Phone:</span>
                <p data-testid="text-report-phone">{selected.phone}</p>
              </div>
              <div>
                <span className="text-sm text-muted-foreground">Medicine Name:</span>
                <p data-testid="text-report-medicine">{selected.medicineName ?? "—"}</p>
              </div>
              <div>
                <span className="text-sm text-muted-foreground">Batch Number:</span>
                <p data-testid="text-report-batch">{selected.batchNumber ?? "—"}</p>
              </div>
              <div>
                <span className="text-sm text-muted-foreground">Side Effect:</span>
                <p className="whitespace-pre-wrap" data-testid="text-report-sideEffect">
                  {selected.sideEffect ?? "—"}
                </p>
              </div>
              <div>
                <span className="text-sm text-muted-foreground">Notes:</span>
                <p className="whitespace-pre-wrap" data-testid="text-report-notes">
                  {selected.notes ?? "—"}
                </p>
              </div>
              <div>
                <span className="text-sm text-muted-foreground">Date:</span>
                <p data-testid="text-report-date">
                  {selected.createdAt
                    ? new Date(selected.createdAt).toLocaleDateString()
                    : "—"}
                </p>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
