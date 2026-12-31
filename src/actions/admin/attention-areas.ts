"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { attentionAreas } from "@/db/schema";
import { requireAdmin } from "@/lib/auth/helpers";
import { createAttentionAreaSchema, updateAttentionAreaSchema } from "@/lib/validation/schemas";

function readAreaFields(formData: FormData) {
  return {
    name: formData.get("name"),
    isAcceptingTickets: formData.get("isAcceptingTickets") === "true",
    businessStartTime: formData.get("businessStartTime") || undefined,
    businessEndTime: formData.get("businessEndTime") || undefined,
    businessDays: formData.get("businessDays") || undefined,
  };
}

function revalidateAreas() {
  for (const route of ["/dashboard/sistema", "/dashboard/configuracion", "/dashboard/tickets/nuevo"]) revalidatePath(route);
}

export async function createAttentionArea(formData: FormData) {
  await requireAdmin();
  const result = createAttentionAreaSchema.safeParse({ ...readAreaFields(formData), slug: formData.get("slug") });
  if (!result.success) return { error: result.error.issues[0]?.message ?? "Datos inválidos" };

  try {
    const created = await db.insert(attentionAreas).values(result.data)
      .onConflictDoNothing({ target: attentionAreas.slug }).returning({ id: attentionAreas.id });
    if (created.length === 0) return { error: "Ya existe un área con ese código" };

    revalidateAreas();
    return { success: true };
  } catch (error) {
    console.error("Error creating attention area:", error);
    return { error: "Error al crear el área" };
  }
}

export async function updateAttentionArea(id: number, formData: FormData) {
  await requireAdmin();
  const result = updateAttentionAreaSchema.safeParse({ ...readAreaFields(formData), id });
  if (!result.success) return { error: result.error.issues[0]?.message ?? "Datos inválidos" };
  const { id: areaId, ...changes } = result.data;

  try {
    const updated = await db.update(attentionAreas).set({ ...changes, updatedAt: new Date() })
      .where(eq(attentionAreas.id, areaId)).returning({ id: attentionAreas.id });
    if (updated.length === 0) return { error: "Área no encontrada" };

    revalidateAreas();
    return { success: true };
  } catch (error) {
    console.error("Error updating attention area:", error);
    return { error: "Error al actualizar el área" };
  }
}
