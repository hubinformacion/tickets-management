"use client";

import { useTransition } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { CalendarIcon, Loader2 } from "lucide-react";
import { es } from "react-day-picker/locale";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import * as z from "zod";
import { createProviderTicketAction, updateProviderTicketAction } from "@/actions/agent/provider-tickets";
import { ProviderTicketPicker } from "@/components/agent/provider-ticket-picker";
import type { ProviderTicketRow } from "@/components/agent/provider-ticket-types";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { PROVIDER_TICKET_PRIORITY_LABELS } from "@/lib/constants/tickets";
import { cn } from "@/lib/utils/cn";
import { dayjs } from "@/lib/utils/date";
import { calendarDateSchema } from "@/lib/validation/schemas";
import type { Provider } from "@/types";

const providerTicketSchema = z.object({
  externalCode: z.string().min(3, "El código debe tener al menos 3 caracteres"),
  title: z.string().min(5, "El título debe tener al menos 5 caracteres"),
  providerId: z.coerce.number().min(1, "Selecciona un proveedor"),
  requestDate: calendarDateSchema,
  description: z.string().min(10, "La descripción debe tener al menos 10 caracteres"),
  priority: z.enum(["none", "baja", "media", "alta", "critica"]).optional().or(z.literal("")),
  ticketId: z.number().nullable().optional(),
});
type ProviderTicketValues = z.infer<typeof providerTicketSchema>;

interface ProviderTicketDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  ticket: ProviderTicketRow | null;
  providers: Provider[];
  onCreated: () => void;
}

export function ProviderTicketDialog({
  open,
  onOpenChange,
  ticket,
  providers,
  onCreated,
}: ProviderTicketDialogProps) {
  const [isPending, startTransition] = useTransition();

  const form = useForm<z.input<typeof providerTicketSchema>, unknown, ProviderTicketValues>({
    resolver: zodResolver(providerTicketSchema),
    defaultValues: {
      externalCode: ticket?.externalCode || "",
      title: ticket?.title || "",
      providerId: ticket?.providerId || ("" as unknown as number),
      requestDate: ticket?.requestDate || "",
      description: ticket?.description || "",
      priority: (ticket?.priority as ProviderTicketValues["priority"]) || "none",
      ticketId: ticket?.ticketId || null,
    },
  });

  async function onSubmit(data: ProviderTicketValues) {
    const formData = new FormData();
    formData.set("externalCode", data.externalCode);
    formData.set("title", data.title);
    formData.set("providerId", data.providerId.toString());
    formData.set("requestDate", data.requestDate);
    formData.set("description", data.description);
    
    if (data.priority && data.priority !== "none") {
      formData.set("priority", data.priority);
    }
    if (data.ticketId) {
      formData.set("ticketId", data.ticketId.toString());
    }

    startTransition(async () => {
      if (ticket) {
        formData.append("id", ticket.id.toString());
        formData.set("status", ticket.status);
        if (ticket.completionDate) {
          formData.set("completionDate", ticket.completionDate);
        }
        const result = await updateProviderTicketAction(formData);
        if (result?.error) {
          toast.error(result.error);
        } else {
          toast.success("Ticket de proveedor actualizado");
          onOpenChange(false);
        }
      } else {
        const result = await createProviderTicketAction(formData);
        if (result?.error) {
          toast.error(result.error);
        } else {
          toast.success("Ticket de proveedor creado");
          onOpenChange(false);
          onCreated();
        }
      }
    });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {ticket ? "Editar ticket de proveedor" : "Nuevo ticket de proveedor"}
          </DialogTitle>
          <DialogDescription>
            {ticket
              ? "Modifica los datos del ticket de proveedor."
              : "Registra un nuevo ticket de proveedor externo."}
          </DialogDescription>
        </DialogHeader>
        
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
            {/* External Code */}
            <FormField
              control={form.control}
              name="externalCode"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Código externo <span className="text-destructive">*</span></FormLabel>
                  <FormControl>
                    <Input placeholder="Ej: TK-2026-001" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Title */}
            <FormField
              control={form.control}
              name="title"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Título <span className="text-destructive">*</span></FormLabel>
                  <FormControl>
                    <Input placeholder="Descripción breve del requerimiento" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Provider */}
            <FormField
              control={form.control}
              name="providerId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Proveedor <span className="text-destructive">*</span></FormLabel>
                  <Select onValueChange={(val) => field.onChange(Number(val))} defaultValue={field.value?.toString()}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Selecciona un proveedor" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {providers.map((p) => (
                        <SelectItem key={p.id} value={p.id.toString()}>
                          {p.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Request Date */}
            <FormField
              control={form.control}
              name="requestDate"
              render={({ field }) => (
                <FormItem className="flex flex-col">
                  <FormLabel>Fecha de requerimiento <span className="text-destructive">*</span></FormLabel>
                  <Popover>
                    <PopoverTrigger asChild>
                      <FormControl>
                        <Button
                          variant={"outline"}
                          className={cn(
                            "w-full pl-3 text-left font-normal",
                            !field.value && "text-muted-foreground"
                          )}
                        >
                          {field.value ? (
                            dayjs(field.value).format("D [de] MMMM [de] YYYY")
                          ) : (
                            <span>Selecciona una fecha</span>
                          )}
                          <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                        </Button>
                      </FormControl>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        locale={es}
                        mode="single"
                        selected={field.value ? new Date(field.value + "T00:00:00") : undefined}
                        onSelect={(date) => field.onChange(date ? dayjs(date).format("YYYY-MM-DD") : "")}
                        disabled={(date) => date > new Date()}
                        autoFocus
                      />
                    </PopoverContent>
                  </Popover>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Description */}
            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Descripción <span className="text-destructive">*</span></FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Detalle del requerimiento al proveedor"
                      className="resize-none"
                      rows={4}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Priority */}
            <FormField
              control={form.control}
              name="priority"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Prioridad <span className="text-muted-foreground text-xs font-normal">(opcional)</span></FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Selecciona una prioridad" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="none">Sin prioridad</SelectItem>
                      {Object.entries(PROVIDER_TICKET_PRIORITY_LABELS).map(([value, label]) => (
                        <SelectItem key={value} value={value}>
                          {label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Linked Ticket (searchable combobox) */}
            <FormField
              control={form.control}
              name="ticketId"
              render={({ field }) => (
                <FormItem className="flex flex-col">
                  <FormLabel>Ticket vinculado <span className="text-muted-foreground text-xs font-normal">(opcional)</span></FormLabel>
                  <ProviderTicketPicker
                    initialTicket={ticket?.ticket ?? null}
                    value={field.value ?? null}
                    onChange={field.onChange}
                  />
                  <FormMessage />
                </FormItem>
              )}
            />

            <DialogFooter className="pt-4">
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={isPending}>
                {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Guardar
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
