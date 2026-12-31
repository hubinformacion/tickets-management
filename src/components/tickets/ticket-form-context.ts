"use client";

import { useMemo } from "react";
import type { TicketFormArea, TicketFormCategory } from "@/components/tickets/ticket-form-types";
import { FED_SIDEBAR_INSTRUCTIONS } from "@/lib/constants/fed-fields";
import type { CreateTicketFormSchema } from "@/lib/validation/schemas";

export interface SidebarContext {
  areaName: string;
  category?: { name: string; description: string | null };
  subcategory?: { name: string; description: string | null };
  tips: string[];
}

// Contexto dinámico del panel lateral según el estado del formulario
export function useSidebarContext(
  selectedAttentionArea: number | null,
  selectedCategory: number | null,
  selectedSubcategory: number | null,
  attentionAreas: TicketFormArea[],
  categories: TicketFormCategory[]
): SidebarContext {
  return useMemo(() => {
    const area = attentionAreas.find(a => a.id === selectedAttentionArea);
    const category = categories.find(c => c.id === selectedCategory);
    const subcategory = category?.subcategories.find(s => s.id === selectedSubcategory);

    const isDiffusion = area?.slug === "DIF";
    const isFed = area?.slug === "FED";

    let tips: string[];
    if (isFed) {
      tips = [
        ...FED_SIDEBAR_INSTRUCTIONS.general,
        ...FED_SIDEBAR_INSTRUCTIONS.plazos,
      ];
    } else if (isDiffusion) {
      tips = [
        "Indica las fechas con la mayor anticipación posible",
        "Describe detalladamente el evento o actividad a difundir",
        "Especifica el público objetivo para una mejor segmentación",
      ];
    } else {
      tips = [
        "Describe el problema con el mayor detalle posible",
        "Adjunta capturas o enlaces relevantes en la descripción",
      ];
    }

    return {
      areaName: area ? area.name : "Selecciona un área para comenzar",
      category: category ? { name: category.name, description: category.description } : undefined,
      subcategory: subcategory ? { name: subcategory.name, description: subcategory.description } : undefined,
      tips,
    };
  }, [selectedAttentionArea, selectedCategory, selectedSubcategory, attentionAreas, categories]);
}

// Progreso del formulario
export function useFormProgress(formValues: Partial<CreateTicketFormSchema>, hasDescription: boolean, isDiffusion: boolean, isFed: boolean) {
  return useMemo(() => {
    let fields;
    if (isDiffusion) {
      fields = [
        { label: "Clasificación", done: Boolean(formValues.attentionAreaId && formValues.categoryId && formValues.subcategoryId) },
        { label: "Asunto", done: Boolean(formValues.title && formValues.title.length >= 5) },
        { label: "Prioridad", done: Boolean(formValues.priority) },
        { label: "Fechas", done: Boolean(formValues.activityStartDate && formValues.desiredDiffusionDate) },
        { label: "Público", done: Boolean(formValues.targetAudience) },
        { label: "Descripción", done: hasDescription },
      ];
    } else if (isFed) {
      fields = [
        { label: "Clasificación", done: Boolean(formValues.attentionAreaId && formValues.categoryId && formValues.subcategoryId) },
        { label: "Asunto", done: Boolean(formValues.title && formValues.title.length >= 5) },
        { label: "Prioridad", done: Boolean(formValues.priority) },
        { label: "Campos extra", done: Boolean(formValues.fedDocumentLink) },
        { label: "Descripción", done: hasDescription },
      ];
    } else {
      fields = [
        { label: "Clasificación", done: Boolean(formValues.attentionAreaId && formValues.categoryId && formValues.subcategoryId) },
        { label: "Asunto", done: Boolean(formValues.title && formValues.title.length >= 5) },
        { label: "Prioridad", done: Boolean(formValues.priority) },
        { label: "Descripción", done: hasDescription },
      ];
    }
    const completed = fields.filter(f => f.done).length;
    return { fields, completed, total: fields.length };
  }, [formValues, hasDescription, isDiffusion, isFed]);
}

export type FormProgress = ReturnType<typeof useFormProgress>;
