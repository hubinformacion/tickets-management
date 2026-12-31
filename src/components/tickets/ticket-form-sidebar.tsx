"use client";

import Link from "next/link";
import { AlertTriangle, Bell, Info, Lightbulb, Loader2 } from "lucide-react";
import type { FormProgress, SidebarContext } from "@/components/tickets/ticket-form-context";
import type { TicketFormUser } from "@/components/tickets/ticket-form-types";
import { Button } from "@/components/ui/button";
import { UserSelector } from "@/components/ui/user-selector";
import { cn } from "@/lib/utils/cn";

interface TicketFormSidebarProps {
  formId: string;
  context: SidebarContext;
  progress: FormProgress;
  users: TicketFormUser[];
  watchers: string[];
  onWatchersChange: (userIds: string[]) => void;
  isPending: boolean;
}

/** Panel de escritorio: progreso, instrucciones, observadores y envío del formulario. */
export function TicketFormSidebar({
  formId, context, progress, users, watchers, onWatchersChange, isPending,
}: TicketFormSidebarProps) {
  return (
    <aside className="hidden lg:flex lg:flex-col w-72 shrink-0 sticky top-4 gap-4">
      <div className="rounded-xl border border-border bg-card p-5 space-y-4">
        {/* Progreso — indicador compacto */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            {progress.fields.map((field, i) => (
              <div
                key={i}
                className={cn(
                  "h-1.5 w-5 rounded-full transition-colors duration-300",
                  field.done ? "bg-foreground" : "bg-muted-foreground/15"
                )}
              />
            ))}
          </div>
          <span className="text-xs tabular-nums text-muted-foreground">
            {progress.completed}/{progress.total}
          </span>
        </div>

        <div className="border-t border-border" />

        {/* Contexto dinámico */}
        <div className="space-y-4">
          {/* Clasificación */}
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <Lightbulb className="h-3.5 w-3.5 text-muted-foreground" />
              <p className="text-xs font-semibold text-foreground">
                {context.areaName}
              </p>
            </div>

            {(context.category || context.subcategory) && (
              <ul className="space-y-2.5 pl-1">
                {context.category && (
                  <li className="flex items-start gap-2.5">
                    <div className="mt-1.5 h-1.5 w-1.5 rounded-full bg-foreground/30 shrink-0" />
                    <div className="space-y-0.5">
                      <p className="text-[11px] font-semibold text-foreground/90 leading-snug">
                        {context.category.name}
                      </p>
                      {context.category.description && (
                        <p className="text-[11px] text-muted-foreground leading-relaxed">
                          {context.category.description}
                        </p>
                      )}
                    </div>
                  </li>
                )}
                {context.subcategory && (
                  <li className="flex items-start gap-2.5">
                    <div className="mt-1.5 h-1.5 w-1.5 rounded-full bg-foreground/30 shrink-0" />
                    <div className="space-y-0.5">
                      <p className="text-[11px] font-semibold text-foreground/90 leading-snug">
                        {context.subcategory.name}
                      </p>
                      {context.subcategory.description && (
                        <p className="text-[11px] text-muted-foreground leading-relaxed">
                          {context.subcategory.description}
                        </p>
                      )}
                    </div>
                  </li>
                )}
              </ul>
            )}
          </div>

          {/* Separador */}
          <div className="border-t border-border/50" />

          {/* Instrucciones */}
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <Info className="h-3.5 w-3.5 text-muted-foreground" />
              <p className="text-xs font-semibold text-foreground">
                Instrucciones
              </p>
            </div>
            <ul className="space-y-2.5 pl-1">
              {context.tips.map((tip, i) => (
                <li key={i} className="flex items-start gap-2.5">
                  <div className="mt-1.5 h-1.5 w-1.5 rounded-full bg-foreground/30 shrink-0" />
                  <span className="text-[11px] text-muted-foreground leading-relaxed">
                    {tip}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="border-t border-border" />

        {/* Aviso de emergencia */}
        <div className="flex items-start gap-2 rounded-lg bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/50 px-3 py-2.5">
          <AlertTriangle className="h-3.5 w-3.5 text-amber-600 dark:text-amber-500 shrink-0 mt-0.5" />
          <div>
            <p className="text-[11px] font-medium text-amber-900 dark:text-amber-200">¿Es un caso crítico?</p>
            <p className="text-[11px] text-amber-800 dark:text-amber-300/80 mt-0.5 leading-relaxed">
              Contáctanos directamente al chat grupal después de crear el ticket.
            </p>
          </div>
        </div>
      </div>

      {/* Tarjeta 2: Notificar a (observadores) */}
      <div className="rounded-xl border border-border bg-card p-5 space-y-3">
        <div className="flex items-center gap-2">
          <Bell className="h-3.5 w-3.5 text-muted-foreground" />
          <p className="text-sm font-medium">Notificar a</p>
        </div>
        <p className="text-[11px] text-muted-foreground leading-relaxed">
          Estos usuarios podrán dar seguimiento al ticket
        </p>
        <UserSelector
          users={users}
          selectedUserIds={watchers}
          onSelectionChange={onWatchersChange}
          placeholder="Buscar personas..."
        />
      </div>

      {/* Tarjeta 3: Acciones */}
      <div className="rounded-xl border border-border bg-card p-4 space-y-2">
        <Button
          type="submit"
          className="w-full"
          disabled={isPending}
          form={formId}
        >
          {isPending && <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />}
          Crear ticket
        </Button>
        <Link href="/dashboard" className="block">
          <Button type="button" variant="ghost" size="sm" className="w-full">
            Cancelar
          </Button>
        </Link>
      </div>
    </aside>
  );
}
