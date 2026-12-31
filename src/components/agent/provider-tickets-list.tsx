"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { CheckCircle, ExternalLink, Pencil, Plus, RotateCcw, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { deleteProviderTicketAction, reopenProviderTicketAction } from "@/actions/agent/provider-tickets";
import { CloseProviderTicketDialog } from "@/components/agent/close-provider-ticket-dialog";
import { ProviderTicketPriorityBadge, ProviderTicketStatusBadge } from "@/components/agent/provider-ticket-badges";
import { ProviderTicketDialog } from "@/components/agent/provider-ticket-dialog";
import type { ProviderTicketRow } from "@/components/agent/provider-ticket-types";
import { DeleteConfirmDialog } from "@/components/shared/delete-confirm-dialog";
import { UserAvatar } from "@/components/shared/user-avatar";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PROVIDER_TICKET_STATUS_LABELS } from "@/lib/constants/tickets";
import type { ProviderTicketListFilters } from "@/lib/providers/ticket-list";
import { formatCalendarDate } from "@/lib/utils/date";
import { buildPageHref } from "@/lib/utils/pagination";
import type { getPagination } from "@/lib/utils/pagination";
import type { Provider, ProviderTicketStatus } from "@/types";

interface ProviderTicketsListProps {
  providerTickets: ProviderTicketRow[];
  providers: Provider[];
  providerOptions: { id: number; name: string }[];
  pagination: ReturnType<typeof getPagination>;
  filters: ProviderTicketListFilters;
}

export function ProviderTicketsList({ providerTickets, providers, providerOptions, pagination, filters }: ProviderTicketsListProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingTicket, setEditingTicket] = useState<ProviderTicketRow | null>(null);
  const [newTicketSession, setNewTicketSession] = useState(0);

  // Close dialog state
  const [closingTicket, setClosingTicket] = useState<ProviderTicketRow | null>(null);

  // Delete state
  const [deleteId, setDeleteId] = useState<number | null>(null);

  const filterProvider = filters.providerId ?? "all";
  const filterStatus = filters.status ?? "all";
  const updateFilter = (key: "providerId" | "status", value: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (value === "all") params.delete(key);
    else params.set(key, value);
    params.delete("page");
    startTransition(() => router.push(`?${params.toString()}`, { scroll: false }));
  };

  // Delete handler
  const handleDelete = () => {
    if (!deleteId) return;
    startTransition(async () => {
      const result = await deleteProviderTicketAction(deleteId);
      if (result.error) {
        toast.error(result.error);
      } else {
        toast.success("Ticket de proveedor eliminado");
        setDeleteId(null);
        router.refresh();
      }
    });
  };

  // Reopen handler
  const handleReopen = (id: number) => {
    startTransition(async () => {
      const result = await reopenProviderTicketAction(id);
      if (result.error) {
        toast.error(result.error);
      } else {
        toast.success("Ticket de proveedor reabierto");
        router.refresh();
      }
    });
  };

  return (
    <div className="space-y-4">
      {/* Toolbar: Filters + New button */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          {/* Provider filter */}
          <Select value={filterProvider} onValueChange={value => updateFilter("providerId", value)} disabled={isPending}>
            <SelectTrigger className="w-[200px]">
              <SelectValue placeholder="Todos los proveedores" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos los proveedores</SelectItem>
              {providerOptions.map((p) => (
                <SelectItem key={p.id} value={p.id.toString()}>
                  {p.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Status filter */}
          <Select value={filterStatus} onValueChange={value => updateFilter("status", value)} disabled={isPending}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Todos los estados" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos los estados</SelectItem>
              {Object.entries(PROVIDER_TICKET_STATUS_LABELS).map(([value, label]) => (
                <SelectItem key={value} value={value}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <Button
          onClick={() => {
            setEditingTicket(null);
            setIsDialogOpen(true);
          }}
        >
          <Plus className="mr-2 h-4 w-4" />
          Nuevo ticket de proveedor
        </Button>
      </div>

      {/* Table */}
      <div className="rounded-md border bg-card shadow-sm">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Código externo</TableHead>
              <TableHead>Título</TableHead>
              <TableHead>Proveedor</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead>Prioridad</TableHead>
              <TableHead>Fecha requerimiento</TableHead>
              <TableHead>Registrado por</TableHead>
              <TableHead>Ticket vinculado</TableHead>
              <TableHead className="text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {providerTickets.length === 0 ? (
              <TableRow>
                <TableCell colSpan={9} className="h-24 text-center text-muted-foreground">
                  {filters.providerId || filters.status
                    ? "No hay tickets que coincidan con los filtros."
                    : "No hay tickets de proveedores registrados."}
                </TableCell>
              </TableRow>
            ) : (
              providerTickets.map((ticket) => (
                <TableRow key={ticket.id}>
                  <TableCell className="font-mono text-sm">{ticket.externalCode}</TableCell>
                  <TableCell className="font-medium max-w-[200px] truncate">
                    {ticket.title}
                  </TableCell>
                  <TableCell>{ticket.provider.name}</TableCell>
                  <TableCell>
                    <ProviderTicketStatusBadge status={ticket.status as ProviderTicketStatus} />
                  </TableCell>
                  <TableCell>
                    <ProviderTicketPriorityBadge priority={ticket.priority} />
                  </TableCell>
                  <TableCell>{formatCalendarDate(ticket.requestDate)}</TableCell>
                  <TableCell>
                    <div className="flex items-center space-x-2">
                      <UserAvatar
                        name={ticket.requestedBy.name}
                        image={ticket.requestedBy.image}
                        size="sm"
                      />
                      <span className="text-sm truncate max-w-[100px]" title={ticket.requestedBy.name}>
                        {ticket.requestedBy.name}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell>
                    {ticket.ticket ? (
                      <Link
                        href={`/dashboard/tickets/${ticket.ticket.ticketCode}`}
                        className="text-sm text-primary hover:underline inline-flex items-center gap-1"
                      >
                        {ticket.ticket.ticketCode}
                        <ExternalLink className="h-3 w-3" />
                      </Link>
                    ) : (
                      <span className="text-muted-foreground text-sm">—</span>
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      {/* Edit — disabled when closed */}
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => {
                          setEditingTicket(ticket);
                          setIsDialogOpen(true);
                        }}
                        disabled={isPending || ticket.status === "cerrado"}
                        aria-label={`Editar ${ticket.externalCode}`}
                        title={ticket.status === "cerrado" ? "No se puede editar un ticket cerrado" : "Editar"}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>

                      {/* Close / Reopen */}
                      {ticket.status === "en_proceso" ? (
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => setClosingTicket(ticket)}
                          disabled={isPending}
                          aria-label={`Cerrar ${ticket.externalCode}`}
                          title="Cerrar ticket"
                        >
                          <CheckCircle className="h-4 w-4 text-green-600" />
                        </Button>
                      ) : (
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleReopen(ticket.id)}
                          disabled={isPending}
                          aria-label={`Reabrir ${ticket.externalCode}`}
                          title="Reabrir ticket"
                        >
                          <RotateCcw className="h-4 w-4 text-blue-600" />
                        </Button>
                      )}

                      {/* Delete */}
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setDeleteId(ticket.id)}
                        disabled={isPending || ticket.status === "cerrado"}
                        aria-label={`Eliminar ${ticket.externalCode}`}
                        title={ticket.status === "cerrado" ? "Los tickets cerrados se conservan" : "Eliminar"}
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <nav aria-label="Paginación de tickets de proveedores" className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-muted-foreground">Mostrando {pagination.from}–{pagination.to} de {pagination.total} tickets de proveedores</p>
        <div className="flex items-center gap-3">
          {pagination.page > 1 ? (
            <Button variant="outline" size="sm" asChild>
              <Link href={buildPageHref(searchParams.toString(), pagination.page - 1)} rel="prev">Anterior</Link>
            </Button>
          ) : <Button variant="outline" size="sm" disabled>Anterior</Button>}
          <span className="text-sm" aria-live="polite">Página {pagination.page} de {pagination.pageCount}</span>
          {pagination.page < pagination.pageCount ? (
            <Button variant="outline" size="sm" asChild>
              <Link href={buildPageHref(searchParams.toString(), pagination.page + 1)} rel="next">Siguiente</Link>
            </Button>
          ) : <Button variant="outline" size="sm" disabled>Siguiente</Button>}
        </div>
      </nav>

      {/* Create/Edit Dialog — key forces re-mount so state resets properly */}
      <ProviderTicketDialog
        key={editingTicket?.id ?? `new-${newTicketSession}`}
        open={isDialogOpen}
        onOpenChange={setIsDialogOpen}
        ticket={editingTicket}
        providers={providers}
        onCreated={() => setNewTicketSession(session => session + 1)}
      />

      {/* Close Dialog */}
      <CloseProviderTicketDialog
        key={`close-${closingTicket?.id ?? "none"}`}
        open={closingTicket !== null}
        onOpenChange={(open) => !open && setClosingTicket(null)}
        ticket={closingTicket}
      />

      {/* Delete Confirm Dialog */}
      <DeleteConfirmDialog
        open={deleteId !== null}
        onOpenChange={(open) => !open && setDeleteId(null)}
        onConfirm={handleDelete}
        title="¿Eliminar ticket de proveedor?"
        description="Esta acción no se puede deshacer. Se eliminará permanentemente el ticket de proveedor."
      />
    </div>
  );
}
