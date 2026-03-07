import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import type { ContactMessage } from "@shared/schema";
import { Card, CardContent } from "@/components/ui/card";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";

export default function AdminMessages() {
  const [selected, setSelected] = useState<ContactMessage | null>(null);

  const { data: messages, isLoading } = useQuery<ContactMessage[]>({
    queryKey: ["/api/admin/contact-messages"],
  });

  return (
    <div className="p-6 space-y-6">
      <h1 className="text-2xl font-bold">Contact Messages</h1>

      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-6 space-y-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-10 w-full" />
              ))}
            </div>
          ) : (
            <Table data-testid="table-messages">
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Subject</TableHead>
                  <TableHead>Date</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {messages?.map((m) => (
                  <TableRow
                    key={m.id}
                    className="cursor-pointer"
                    onClick={() => setSelected(m)}
                    data-testid={`row-message-${m.id}`}
                  >
                    <TableCell>{m.name}</TableCell>
                    <TableCell>{m.email}</TableCell>
                    <TableCell>{m.subject}</TableCell>
                    <TableCell>
                      {m.createdAt
                        ? new Date(m.createdAt).toLocaleDateString()
                        : "—"}
                    </TableCell>
                  </TableRow>
                ))}
                {messages?.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={4} className="text-center text-muted-foreground py-8">
                      No messages yet.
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
            <DialogTitle>Message from {selected?.name}</DialogTitle>
          </DialogHeader>
          {selected && (
            <div className="space-y-3">
              <div>
                <span className="text-sm text-muted-foreground">Email:</span>
                <p data-testid="text-message-email">{selected.email}</p>
              </div>
              <div>
                <span className="text-sm text-muted-foreground">Subject:</span>
                <p data-testid="text-message-subject">{selected.subject}</p>
              </div>
              <div>
                <span className="text-sm text-muted-foreground">Date:</span>
                <p data-testid="text-message-date">
                  {selected.createdAt
                    ? new Date(selected.createdAt).toLocaleDateString()
                    : "—"}
                </p>
              </div>
              <div>
                <span className="text-sm text-muted-foreground">Message:</span>
                <p className="whitespace-pre-wrap" data-testid="text-message-body">
                  {selected.message}
                </p>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
