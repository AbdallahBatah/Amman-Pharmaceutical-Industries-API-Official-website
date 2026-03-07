import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import type { JobApplication } from "@shared/schema";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Download } from "lucide-react";

export default function AdminJobApplications() {
  const [selected, setSelected] = useState<JobApplication | null>(null);

  const { data: applications, isLoading } = useQuery<JobApplication[]>({
    queryKey: ["/api/admin/job-applications"],
  });

  return (
    <div className="p-6 space-y-6">
      <h1 className="text-2xl font-bold">Job Applications</h1>

      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-6 space-y-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-10 w-full" />
              ))}
            </div>
          ) : (
            <Table data-testid="table-job-applications">
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Date</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {applications?.map((a) => (
                  <TableRow
                    key={a.id}
                    className="cursor-pointer"
                    onClick={() => setSelected(a)}
                    data-testid={`row-application-${a.id}`}
                  >
                    <TableCell>{a.firstName}</TableCell>
                    <TableCell>{a.email}</TableCell>
                    <TableCell>{a.jobRole}</TableCell>
                    <TableCell>
                      {a.createdAt
                        ? new Date(a.createdAt).toLocaleDateString()
                        : "—"}
                    </TableCell>
                  </TableRow>
                ))}
                {applications?.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={4} className="text-center text-muted-foreground py-8">
                      No applications yet.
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
            <DialogTitle>Application Details</DialogTitle>
          </DialogHeader>
          {selected && (
            <div className="space-y-3">
              <div>
                <span className="text-sm text-muted-foreground">Name:</span>
                <p data-testid="text-app-name">{selected.firstName}</p>
              </div>
              <div>
                <span className="text-sm text-muted-foreground">Email:</span>
                <p data-testid="text-app-email">{selected.email}</p>
              </div>
              <div>
                <span className="text-sm text-muted-foreground">Phone:</span>
                <p data-testid="text-app-phone">{selected.phone}</p>
              </div>
              <div>
                <span className="text-sm text-muted-foreground">Role:</span>
                <p data-testid="text-app-role">{selected.jobRole}</p>
              </div>
              <div>
                <span className="text-sm text-muted-foreground">Notes:</span>
                <p className="whitespace-pre-wrap" data-testid="text-app-notes">
                  {selected.notes ?? "—"}
                </p>
              </div>
              <div>
                <span className="text-sm text-muted-foreground">Date:</span>
                <p data-testid="text-app-date">
                  {selected.createdAt
                    ? new Date(selected.createdAt).toLocaleDateString()
                    : "—"}
                </p>
              </div>
              <div>
                <span className="text-sm text-muted-foreground">CV:</span>
                <div className="mt-1">
                  <a
                    href={`/uploads/${selected.cvPath}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-testid="link-download-cv"
                  >
                    <Button variant="outline">
                      <Download className="mr-2 h-4 w-4" /> Download CV
                    </Button>
                  </a>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
