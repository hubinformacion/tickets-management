"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CalendarIcon, Loader2 } from "lucide-react";
import { es } from "react-day-picker/locale";
import { toast } from "sonner";
import { closeProviderTicketAction } from "@/actions/agent/provider-tickets";
import type { ProviderTicketRow } from "@/components/agent/provider-ticket-types";
import { SurveyRatingField } from "@/components/surveys/survey-rating-field";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { PROVIDER_SURVEY_QUESTIONS } from "@/lib/constants/tickets";
import { cn } from "@/lib/utils/cn";
import { dayjs } from "@/lib/utils/date";
import type { SurveyRating } from "@/types";

type ProviderSurveyKey = typeof PROVIDER_SURVEY_QUESTIONS[number]["key"];

interface CloseProviderTicketDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  ticket: ProviderTicketRow | null;
}

export function CloseProviderTicketDialog({
  open,
  onOpenChange,
  ticket,
}: CloseProviderTicketDialogProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [completionDate, setCompletionDate] = useState<string>("");
  const [includeSurvey, setIncludeSurvey] = useState(false);
  const [ratings, setRatings] = useState<Partial<Record<ProviderSurveyKey, SurveyRating>>>({});

  function resetForm() {
    setCompletionDate("");
    setIncludeSurvey(false);
    setRatings({});
  }

  const allRatingsFilled = includeSurvey
    ? PROVIDER_SURVEY_QUESTIONS.every((q) => ratings[q.key] !== undefined)
    : true;

  function handleClose() {
    if (!ticket) return;
    if (!completionDate) {
      toast.error("Selecciona la fecha de atención para cerrar el ticket");
      return;
    }
    if (includeSurvey && !allRatingsFilled) {
      toast.error("Completa todas las calificaciones antes de cerrar");
      return;
    }

    const formData = new FormData();
    formData.set("id", ticket.id.toString());
    formData.set("completionDate", completionDate);

    if (includeSurvey && allRatingsFilled) {
      PROVIDER_SURVEY_QUESTIONS.forEach((q) => {
        formData.set(q.key, ratings[q.key]!.toString());
      });
    }

    startTransition(async () => {
      const result = await closeProviderTicketAction(formData);
      if (result?.error) {
        toast.error(result.error);
      } else {
        toast.success(
          includeSurvey && allRatingsFilled
            ? "Ticket cerrado y evaluación registrada"
            : "Ticket de proveedor cerrado"
        );
        onOpenChange(false);
        resetForm();
        router.refresh();
      }
    });
  }

  return (
    <Dialog open={open} onOpenChange={(val) => { onOpenChange(val); if (!val) resetForm(); }}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Cerrar ticket de proveedor</DialogTitle>
          <DialogDescription>
            {ticket
              ? `Vas a cerrar "${ticket.externalCode}". Indica la fecha de atención y, opcionalmente, evalúa al proveedor.`
              : "Indica la fecha de atención para cerrar el ticket."}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5 py-2">
          {/* Fecha de atención */}
          <div className="grid gap-2">
            <Label>Fecha de atención <span className="text-destructive">*</span></Label>
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  className={cn(
                    "w-full justify-start text-left font-normal text-sm",
                    !completionDate && "text-muted-foreground"
                  )}
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {completionDate
                    ? dayjs(completionDate).format("D [de] MMMM [de] YYYY")
                    : "Selecciona la fecha de atención"}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  locale={es}
                  mode="single"
                  selected={completionDate ? new Date(completionDate + "T00:00:00") : undefined}
                  onSelect={(date) => {
                    setCompletionDate(date ? dayjs(date).format("YYYY-MM-DD") : "");
                  }}
                  disabled={(date) => {
                    if (!ticket) return false;
                    const selected = dayjs(date).startOf("day");
                    return selected.isBefore(dayjs(ticket.requestDate).startOf("day")) || selected.isAfter(dayjs().startOf("day"));
                  }}
                  autoFocus
                />
              </PopoverContent>
            </Popover>
            <p className="text-xs text-muted-foreground">
              Fecha en la que el proveedor atendió el requerimiento.
            </p>
          </div>

          {/* Toggle para encuesta */}
          <div className="border rounded-lg overflow-hidden">
            <button
              type="button"
              aria-expanded={includeSurvey}
              onClick={() => setIncludeSurvey((v) => !v)}
              className="w-full flex items-center justify-between px-4 py-3 bg-muted/30 hover:bg-muted/50 transition-colors text-sm font-medium"
            >
              <span className="flex items-center gap-2">
                <span className="text-base">⭐</span>
                Evaluar al proveedor
                <span className="text-xs font-normal text-muted-foreground">(opcional)</span>
              </span>
              <span className={cn(
                "text-xs px-2 py-0.5 rounded-full font-medium transition-colors",
                includeSurvey
                  ? "bg-green-100 text-green-700 dark:bg-green-950/40 dark:text-green-400"
                  : "bg-muted text-muted-foreground"
              )}>
                {includeSurvey ? "Activada" : "Omitir"}
              </span>
            </button>

            {includeSurvey && (
              <div className="px-4 py-4 space-y-4 border-t">
                <p className="text-xs text-muted-foreground">
                  Califica del 1 (muy malo) al 5 (excelente) el desempeño del proveedor.
                </p>

                {PROVIDER_SURVEY_QUESTIONS.map((q) => (
                  <SurveyRatingField
                    key={q.key}
                    question={q.label}
                    lowLabel={q.lowLabel}
                    highLabel={q.highLabel}
                    value={ratings[q.key]}
                    onValueChange={(value) => setRatings((prev) => ({ ...prev, [q.key]: value }))}
                    disabled={isPending}
                  />
                ))}
              </div>
            )}
          </div>
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => { onOpenChange(false); resetForm(); }} disabled={isPending}>
            Cancelar
          </Button>
          <Button
            onClick={handleClose}
            disabled={isPending || !completionDate || (includeSurvey && !allRatingsFilled)}
          >
            {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {includeSurvey ? "Cerrar y evaluar" : "Cerrar ticket"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
