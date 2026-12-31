"use client";

import type { UseFormReturn } from "react-hook-form";
import type { TicketFormArea, TicketFormCategory } from "@/components/tickets/ticket-form-types";
import { FormControl, FormField, FormItem, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils/cn";
import type { CreateTicketFormSchema } from "@/lib/validation/schemas";

interface ClassificationSelectProps {
  form: UseFormReturn<CreateTicketFormSchema>;
  name: "attentionAreaId" | "categoryId" | "subcategoryId";
  placeholder: string;
  options: { id: number; label: string; disabled?: boolean }[];
  disabled?: boolean;
  onSelect: (id: number) => void;
}

function ClassificationSelect({ form, name, placeholder, options, disabled, onSelect }: ClassificationSelectProps) {
  return (
    <FormField
      control={form.control}
      name={name}
      render={({ field }) => (
        <FormItem>
          <Select
            onValueChange={(value) => {
              field.onChange(Number(value));
              onSelect(Number(value));
            }}
            value={field.value ? field.value.toString() : ""}
            disabled={disabled}
            required
          >
            <FormControl>
              <SelectTrigger
                size="sm"
                aria-label={placeholder}
                className={cn(
                  "w-fit text-xs rounded-md border gap-1 pl-2.5 pr-1.5 max-w-[200px]",
                  field.value
                    ? "border-foreground/15 text-foreground"
                    : "border-dashed border-muted-foreground/30 text-muted-foreground"
                )}
              >
                <SelectValue placeholder={placeholder} />
              </SelectTrigger>
            </FormControl>
            <SelectContent>
              {options.map(option => (
                <SelectItem key={option.id} value={option.id.toString()} disabled={option.disabled}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <FormMessage />
        </FormItem>
      )}
    />
  );
}

interface TicketClassificationFieldsProps {
  form: UseFormReturn<CreateTicketFormSchema>;
  attentionAreas: TicketFormArea[];
  categories: TicketFormCategory[];
  selectedAttentionArea: number | null;
  selectedCategory: number | null;
  onAreaChange: (areaId: number) => void;
  onCategoryChange: (categoryId: number) => void;
  onSubcategoryChange: (subcategoryId: number) => void;
}

/** Primer paso del formulario: área, categoría y subcategoría en cascada. */
export function TicketClassificationFields({
  form, attentionAreas, categories, selectedAttentionArea, selectedCategory,
  onAreaChange, onCategoryChange, onSubcategoryChange,
}: TicketClassificationFieldsProps) {
  const areaCategories = selectedAttentionArea
    ? categories.filter(category => category.attentionAreaId === selectedAttentionArea)
    : [];
  const subcategories = categories.find(category => category.id === selectedCategory)?.subcategories ?? [];

  return (
    <div className="rounded-xl border border-border bg-card p-6">
      <p className="text-sm font-medium mb-1">Clasifica tu solicitud</p>
      <p className="text-xs text-muted-foreground mb-4">
        Selecciona el área, categoría y subcategoría para continuar
      </p>
      <div className="flex items-center gap-2 flex-wrap">
        <ClassificationSelect
          form={form}
          name="attentionAreaId"
          placeholder="Área de atención"
          options={attentionAreas.map(area => ({
            id: area.id,
            label: area.isAcceptingTickets ? area.name : `${area.name} (Cerrado)`,
            disabled: !area.isAcceptingTickets,
          }))}
          onSelect={onAreaChange}
        />

        <span className="text-muted-foreground/30 text-sm select-none">/</span>

        <ClassificationSelect
          form={form}
          name="categoryId"
          placeholder="Categoría"
          options={areaCategories.map(category => ({ id: category.id, label: category.name }))}
          disabled={!selectedAttentionArea || areaCategories.length === 0}
          onSelect={onCategoryChange}
        />

        <span className="text-muted-foreground/30 text-sm select-none">/</span>

        <ClassificationSelect
          form={form}
          name="subcategoryId"
          placeholder="Subcategoría"
          options={subcategories.map(subcategory => ({ id: subcategory.id, label: subcategory.name }))}
          disabled={!selectedCategory || subcategories.length === 0}
          onSelect={onSubcategoryChange}
        />
      </div>
    </div>
  );
}
