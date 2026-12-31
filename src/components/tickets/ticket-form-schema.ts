import { getFedFieldConfig } from "@/lib/constants/fed-fields";
import { createTicketFormSchema, type CreateTicketFormSchema } from "@/lib/validation/schemas";

export interface TicketFormVariant {
  isDiffusion: boolean;
  isFondoEditorial: boolean;
  selectedSubcategoryName: string | null;
}

/** Añade al esquema común los campos obligatorios de cada área. El servidor vuelve a validar. */
export function buildTicketFormSchema({ isDiffusion, isFondoEditorial, selectedSubcategoryName }: TicketFormVariant) {
  return createTicketFormSchema.superRefine((data, ctx) => {
    if (!data.priority) {
      ctx.addIssue({
        code: "custom",
        message: "Selecciona una prioridad",
        path: ["priority"],
      });
    }

    if (isDiffusion) {
      if (!data.activityStartDate) {
        ctx.addIssue({
          code: "custom",
          message: "La fecha de inicio de la actividad es obligatoria",
          path: ["activityStartDate"],
        });
      }
      if (!data.desiredDiffusionDate) {
        ctx.addIssue({
          code: "custom",
          message: "La fecha deseada de difusión es obligatoria",
          path: ["desiredDiffusionDate"],
        });
      }
      if (!data.targetAudience || data.targetAudience.trim() === "") {
        ctx.addIssue({
          code: "custom",
          message: "El público objetivo es obligatorio",
          path: ["targetAudience"],
        });
      }
    }

    // Validación dinámica para Fondo Editorial
    if (isFondoEditorial && selectedSubcategoryName) {
      const config = getFedFieldConfig(selectedSubcategoryName);
      if (config) {
        if (config.requestType && !data.fedRequestType) {
          ctx.addIssue({
            code: "custom",
            message: "Selecciona el tipo de solicitud",
            path: ["fedRequestType"],
          });
        }
        if (config.documentLink?.required && !data.fedDocumentLink) {
          ctx.addIssue({
            code: "custom",
            message: "El link del documento es obligatorio",
            path: ["fedDocumentLink"],
          });
        }
        if (config.quantity?.required && !data.fedQuantity) {
          ctx.addIssue({
            code: "custom",
            message: `${config.quantity.label} es obligatorio`,
            path: ["fedQuantity"],
          });
        }
        if (config.numberOfPages?.required && !data.fedNumberOfPages) {
          ctx.addIssue({
            code: "custom",
            message: "El número de páginas es obligatorio",
            path: ["fedNumberOfPages"],
          });
        }
        if (config.maxWords && data.description) {
          const plainText = data.description.replace(/<[^>]*>/g, " ").trim();
          const wordCount = plainText.split(/\s+/).filter(Boolean).length;
          if (wordCount > config.maxWords) {
            ctx.addIssue({
              code: "custom",
              message: `La descripción no debe superar las ${config.maxWords} palabras (actual: ${wordCount} palabras)`,
              path: ["description"],
            });
          }
        }
      }
    }
  });
}

interface TicketSubmissionOptions extends TicketFormVariant {
  watchers: string[];
  uploadToken: string;
}

/** Convierte los valores del formulario al FormData que espera la acción del servidor. */
export function buildTicketFormData(
  data: CreateTicketFormSchema,
  { isDiffusion, isFondoEditorial, selectedSubcategoryName, watchers, uploadToken }: TicketSubmissionOptions,
): FormData {
  const formData = new FormData();

  // Separar campos FED del resto
  const fedKeys = ["fedRequestType", "fedDocumentLink", "fedQuantity", "fedNumberOfPages"] as const;

  Object.entries(data).forEach(([key, value]) => {
    // Saltar campos FED — se serializan como metadata
    if (fedKeys.includes(key as typeof fedKeys[number])) return;
    if (value !== undefined && value !== null && value !== "") {
      formData.append(key, value.toString());
    }
  });

  // Serializar metadata FED como JSON
  if (isFondoEditorial) {
    const metadata: Record<string, unknown> = {};
    if (data.fedRequestType) metadata.requestType = data.fedRequestType;
    if (data.fedDocumentLink) metadata.documentLink = data.fedDocumentLink;
    if (data.fedQuantity) {
      metadata.quantity = data.fedQuantity;
      // Obtener label de cantidad de la config
      if (selectedSubcategoryName) {
        const config = getFedFieldConfig(selectedSubcategoryName);
        if (config?.quantity) metadata.quantityLabel = config.quantity.label;
      }
    }
    if (data.fedNumberOfPages) metadata.numberOfPages = data.fedNumberOfPages;

    if (Object.keys(metadata).length > 0) {
      formData.append("metadata", JSON.stringify(metadata));
    }
  }

  formData.append("watchers", JSON.stringify(watchers));
  if (!isDiffusion) {
    formData.append("uploadToken", uploadToken);
  }

  return formData;
}
