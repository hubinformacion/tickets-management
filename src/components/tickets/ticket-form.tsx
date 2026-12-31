"use client";

import { useForm, useWatch, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { CreateTicketFormSchema } from "@/lib/validation/schemas";

import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormDescription, FormMessage } from "@/components/ui/form";

import { toast } from "sonner";
import { createTicketAction } from "@/actions/tickets";
import { useState, useTransition, useMemo, lazy, Suspense, useCallback, useId } from "react";
import {
  Loader2,
  ArrowLeft,
  Bell,
  Paperclip,
} from "lucide-react";
import { UserSelector } from "@/components/ui/user-selector";
import Link from "next/link";
import { RichTextEditor } from "@/components/shared/rich-text-editor";
import { cn } from "@/lib/utils/cn";

import { TooltipProvider } from "@/components/ui/tooltip";
import { PrioritySelector } from "@/components/tickets/priority-selector";
import { DiffusionFields } from "@/components/tickets/diffusion-fields";
import { FedFields } from "@/components/tickets/fed-fields";
import { TicketClassificationFields } from "@/components/tickets/ticket-classification-fields";
import { useFormProgress, useSidebarContext } from "@/components/tickets/ticket-form-context";
import { buildTicketFormData, buildTicketFormSchema } from "@/components/tickets/ticket-form-schema";
import { TicketFormSidebar } from "@/components/tickets/ticket-form-sidebar";
import type { TicketFormArea, TicketFormCategory, TicketFormUser } from "@/components/tickets/ticket-form-types";
import { getFedFieldConfig } from "@/lib/constants/fed-fields";
import { MAX_ATTACHMENT_SIZE_LABEL } from "@/lib/constants/attachments";

const FileUpload = lazy(() =>
  import("@/components/shared/file-upload").then(mod => ({ default: mod.FileUpload }))
);

const FORM_ID = "ticket-form";

interface NewTicketFormProps {
  availableUsers: TicketFormUser[];
  allowNewTickets?: boolean;
  categories: TicketFormCategory[];
  attentionAreas: TicketFormArea[];
  disabledMessage?: string | null;
}

export function NewTicketForm({
  availableUsers,
  allowNewTickets = true,
  categories,
  attentionAreas,
  disabledMessage,
}: NewTicketFormProps) {
  const descriptionLabelId = useId();
  const [isPending, startTransition] = useTransition();
  const [selectedCategory, setSelectedCategory] = useState<number | null>(null);
  const [selectedSubcategory, setSelectedSubcategory] = useState<number | null>(null);
  const [selectedAttentionArea, setSelectedAttentionArea] = useState<number | null>(null);
  const [selectedAreaSlug, setSelectedAreaSlug] = useState<string | null>(null);
  const [selectedWatchers, setSelectedWatchers] = useState<string[]>([]);
  const [uploadToken] = useState(() => crypto.randomUUID());
  // Para "Otro" en público objetivo
  const [targetAudienceMode, setTargetAudienceMode] = useState<"preset" | "custom">("preset");
  const [customTargetAudience, setCustomTargetAudience] = useState("");

  const isDiffusion = selectedAreaSlug === "DIF";
  const isFondoEditorial = selectedAreaSlug === "FED";

  // Resolver nombre de subcategoría seleccionada (para FedFields)
  const selectedSubcategoryName = useMemo(() => {
    if (!isFondoEditorial || !selectedCategory || !selectedSubcategory) return null;
    const cat = categories.find(c => c.id === selectedCategory);
    return cat?.subcategories.find(s => s.id === selectedSubcategory)?.name ?? null;
  }, [isFondoEditorial, selectedCategory, selectedSubcategory, categories]);

  const dynamicSchema = useMemo(
    () => buildTicketFormSchema({ isDiffusion, isFondoEditorial, selectedSubcategoryName }),
    [isDiffusion, isFondoEditorial, selectedSubcategoryName],
  );

  // Un único formulario con schema unificado
  const form = useForm<CreateTicketFormSchema>({
    resolver: zodResolver(dynamicSchema) as Resolver<CreateTicketFormSchema>,
    defaultValues: {
      title: "",
      description: "",
      activityStartDate: "",
      desiredDiffusionDate: "",
      targetAudience: "",
      fedRequestType: "",
      fedDocumentLink: "",
      fedQuantity: undefined,
      fedNumberOfPages: undefined,
    },
  });

  const watchedValues = useWatch({ control: form.control });
  const hasDescription = Boolean(watchedValues.description && watchedValues.description.length >= 10);

  const sidebarContext = useSidebarContext(selectedAttentionArea, selectedCategory, selectedSubcategory, attentionAreas, categories);
  const progress = useFormProgress(watchedValues, hasDescription, isDiffusion, isFondoEditorial);

  // Cuando cambia el área, resetear campos específicos y sincronizar el estado
  const handleAreaChange = useCallback((areaId: number) => {
    const area = attentionAreas.find(a => a.id === areaId);
    const newSlug = area?.slug || null;

    setSelectedAttentionArea(areaId);
    setSelectedAreaSlug(newSlug);
    setSelectedCategory(null);
    setSelectedSubcategory(null);
    setTargetAudienceMode("preset");
    setCustomTargetAudience("");

    // Conservar campos compartidos, limpiar campos específicos de área
    const currentTitle = form.getValues("title");
    const currentDescription = form.getValues("description");

    form.reset({
      title: currentTitle,
      description: currentDescription,
      attentionAreaId: areaId,
      // Limpiar campos específicos
      priority: undefined,
      activityStartDate: "",
      desiredDiffusionDate: "",
      targetAudience: "",
      // Limpiar campos FED
      fedRequestType: "",
      fedDocumentLink: "",
      fedQuantity: undefined,
      fedNumberOfPages: undefined,
    });
  }, [attentionAreas, form]);

  if (!allowNewTickets) {
    return (
      <div className="max-w-4xl mx-auto">
        <div className="bg-muted border border-border rounded-lg p-6 text-center">
          <h2 className="text-xl font-semibold text-foreground mb-2">
            Creación de tickets temporalmente deshabilitada
          </h2>
          <p className="text-muted-foreground">
            {disabledMessage || "Actualmente no se pueden crear nuevos tickets. Por favor, intenta más tarde o contacta al administrador."}
          </p>
          <div className="mt-6">
            <Link href="/dashboard">
              <Button variant="outline">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Volver a mis tickets
              </Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const onSubmit = (data: CreateTicketFormSchema) => {
    const formData = buildTicketFormData(data, {
      isDiffusion, isFondoEditorial, selectedSubcategoryName, watchers: selectedWatchers, uploadToken,
    });

    startTransition(async () => {
      const result = await createTicketAction(formData);
      if (result?.error) {
        toast.error(result.error);
      } else {
        toast.success("Ticket creado correctamente");
      }
    });
  };

  // Clasificación completa: el usuario ya eligió área + categoría + subcategoría
  const hasClassification = Boolean(selectedAttentionArea && selectedCategory && selectedSubcategory);

  return (
    <div className="max-w-6xl mx-auto pb-2">
      {/* Encabezado */}
      <div className="mb-5">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors mb-2"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Volver
        </Link>
        <h1 className="text-2xl font-semibold tracking-tight">Nuevo requerimiento</h1>
      </div>

      <div className="flex gap-8 items-start">
        <div className="flex-1 min-w-0">
          <Form {...form}>
            <TooltipProvider delayDuration={300}>
              <form onSubmit={form.handleSubmit(onSubmit)} id={FORM_ID}>
                <TicketClassificationFields
                  form={form}
                  attentionAreas={attentionAreas}
                  categories={categories}
                  selectedAttentionArea={selectedAttentionArea}
                  selectedCategory={selectedCategory}
                  onAreaChange={handleAreaChange}
                  onCategoryChange={(categoryId) => {
                    setSelectedCategory(categoryId);
                    form.setValue("subcategoryId", 0);
                    setSelectedSubcategory(null);
                  }}
                  onSubcategoryChange={setSelectedSubcategory}
                />

                <div
                  className={cn(
                    "grid transition-all duration-300 ease-in-out",
                    hasClassification
                      ? "grid-rows-[1fr] opacity-100 mt-5"
                      : "grid-rows-[0fr] opacity-0 mt-0"
                  )}
                >
                  <div className="overflow-hidden">
                    <div className="rounded-xl border border-border bg-card">
                      <FormField
                        control={form.control}
                        name="title"
                        render={({ field }) => (
                          <FormItem className="p-0">
                            <FormLabel className="sr-only">Título del ticket</FormLabel>
                            <FormControl>
                              <input
                                {...field}
                                type="text"
                                placeholder="¿Qué necesitas resolver?"
                                className="w-full bg-transparent text-xl font-medium placeholder:text-muted-foreground/50 outline-none px-6 pt-6 pb-2 tracking-tight"
                                autoComplete="off"
                                required
                              />
                            </FormControl>
                            <FormMessage className="px-6 pb-2" />
                          </FormItem>
                        )}
                      />

                      {/* Separador */}
                      <div className="mx-6 border-t border-border" />

                      <div className="px-6 pb-5 pt-4">
                        <FormField
                          control={form.control}
                          name="priority"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel className="text-sm font-medium">
                                Prioridad <span className="text-muted-foreground">*</span>
                              </FormLabel>
                              <p className="text-xs text-muted-foreground mb-2">
                                Define la urgencia de tu solicitud para ayudar al equipo a priorizar
                              </p>
                              <PrioritySelector value={field.value} onChange={field.onChange} />
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>

                      {isDiffusion && (
                        <>
                          <div className="mx-6 border-t border-border" />
                          <div className="px-6 pb-5 pt-4">
                            <DiffusionFields
                              form={form}
                              targetAudienceMode={targetAudienceMode}
                              setTargetAudienceMode={setTargetAudienceMode}
                              customTargetAudience={customTargetAudience}
                              setCustomTargetAudience={setCustomTargetAudience}
                            />
                          </div>
                        </>
                      )}

                      {isFondoEditorial && selectedSubcategoryName ? (
                        <>
                          <div className="mx-6 border-t border-border" />
                          <div className="px-6 pb-5 pt-4">
                            <FedFields
                              form={form}
                              subcategoryName={selectedSubcategoryName}
                            />
                          </div>
                        </>
                      ) : null}
                    </div>

                    <div className="mt-5 rounded-xl border border-border bg-card">
                      {/* Descripción */}
                      <div className="px-6 pt-5 pb-4">
                        <FormField
                          control={form.control}
                          name="description"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel id={descriptionLabelId} className="text-sm font-medium">
                                Descripción <span className="text-muted-foreground">*</span>
                              </FormLabel>
                              <FormDescription className="text-xs text-muted-foreground mb-1">
                                {isDiffusion
                                  ? "Recuerda que, para solicitar piezas gráficas u otros materiales, el texto debe estar previamente revisado y validado, cargado en Cendoc y compartido con todo el equipo del CIE en modo lector."
                                  : isFondoEditorial
                                    ? "Describe tu requerimiento con el mayor detalle posible (máximo 300 palabras)."
                                    : "Detalla el problema o solicitud. Incluye pasos para reproducirlo, contexto relevante y el resultado esperado."
                                }
                              </FormDescription>
                              <FormControl>
                                <RichTextEditor
                                  ref={field.ref}
                                  onBlur={field.onBlur}
                                  aria-labelledby={descriptionLabelId}
                                  aria-required="true"
                                  value={field.value}
                                  onChange={field.onChange}
                                  placeholder={isDiffusion
                                    ? "Ej: Se requiere la difusión del evento de graduación 2026, que incluye..."
                                    : isFondoEditorial
                                      ? "Ej: Se requiere el diseño de una pieza gráfica para el evento de..."
                                      : "Ej: Al intentar acceder al sistema de notas, aparece un error 500. Esto ocurre desde ayer..."
                                  }
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>

                      {/* Archivos adjuntos — solo para áreas que no son Difusión */}
                      {(!isDiffusion && (!isFondoEditorial || (selectedSubcategoryName && getFedFieldConfig(selectedSubcategoryName)?.allowAttachments))) && (
                        <>
                          {/* Separador */}
                          <div className="mx-6 border-t border-border" />

                          <div className="px-6 pt-4 pb-6">
                            <div className="flex items-center gap-2 mb-1">
                              <Paperclip className="h-3.5 w-3.5 text-muted-foreground" />
                              <p className="text-sm font-medium">Archivos adjuntos</p>
                              <span className="text-xs text-muted-foreground">(opcional)</span>
                            </div>
                            <p className="text-xs text-muted-foreground mb-3">
                              Adjunta capturas de pantalla, documentos u otros archivos relevantes. Máximo {MAX_ATTACHMENT_SIZE_LABEL} por archivo.
                            </p>
                            <Suspense fallback={null}>
                              <FileUpload uploadToken={uploadToken} />
                            </Suspense>
                          </div>
                        </>
                      )}
                    </div>

                    <div className="mt-3 rounded-xl border border-border bg-card p-5 lg:hidden">
                      <div className="flex items-center gap-2 mb-1">
                        <Bell className="h-3.5 w-3.5 text-muted-foreground" />
                        <p className="text-sm font-medium">Notificar a</p>
                      </div>
                      <p className="text-xs text-muted-foreground mb-3">
                        Estos usuarios podrán dar seguimiento al ticket
                      </p>
                      <UserSelector
                        users={availableUsers}
                        selectedUserIds={selectedWatchers}
                        onSelectionChange={setSelectedWatchers}
                        placeholder="Buscar personas..."
                      />
                    </div>
                  </div>
                </div>

                {hasClassification && (
                  <div className="sticky bottom-0 mt-6 lg:hidden">
                    <div className="rounded-xl border border-border bg-card/95 backdrop-blur-sm px-5 py-3.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-muted-foreground tabular-nums">
                          {progress.completed} de {progress.total}
                        </span>
                        <div className="flex items-center gap-2">
                          <Link href="/dashboard">
                            <Button type="button" variant="ghost" size="sm">
                              Cancelar
                            </Button>
                          </Link>
                          <Button type="submit" size="sm" disabled={isPending}>
                            {isPending && <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />}
                            Crear ticket
                          </Button>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </form>
            </TooltipProvider>
          </Form>
        </div>

        <TicketFormSidebar
          formId={FORM_ID}
          context={sidebarContext}
          progress={progress}
          users={availableUsers}
          watchers={selectedWatchers}
          onWatchersChange={setSelectedWatchers}
          isPending={isPending}
        />
      </div>
    </div>
  );
}
