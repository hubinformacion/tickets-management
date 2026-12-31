"use server";

import { db } from "@/db";
import { providers } from "@/db/schema";
import { requireAgent, getSession } from "@/lib/auth/helpers";
import { createProviderSchema, updateProviderSchema } from "@/lib/validation/schemas";
import { eq, and } from "drizzle-orm";
import { revalidatePath } from "next/cache";

export async function createAgentProviderAction(formData: FormData) {
  await requireAgent();
  const session = await getSession();
  if (!session?.user?.attentionAreaId) {
    return { error: "No tienes un área asignada" };
  }

  // El área sale de la sesión, nunca del formulario.
  const result = createProviderSchema.safeParse({
    name: formData.get("name"),
    attentionAreaId: session.user.attentionAreaId,
  });
  if (!result.success) {
    return { error: result.error.issues[0]?.message ?? "Datos inválidos" };
  }

  try {
    await db.insert(providers).values(result.data);
    revalidatePath("/dashboard/configuracion");
    return { success: true };
  } catch (error) {
    console.error("Error creating provider:", error);
    return { error: "Error al crear el proveedor" };
  }
}

export async function updateAgentProviderAction(formData: FormData) {
  await requireAgent();
  const session = await getSession();
  if (!session?.user?.attentionAreaId) {
    return { error: "No tienes un área asignada" };
  }

  const rawData = {
    id: formData.get("id"),
    name: formData.get("name"),
    isActive: formData.get("isActive") === "true",
  };

  const result = updateProviderSchema.safeParse(rawData);
  if (!result.success) {
    return { error: result.error.issues[0]?.message ?? "Datos inválidos" };
  }

  // Verify provider belongs to agent's area
  const existing = await db.query.providers.findFirst({
    where: and(
      eq(providers.id, result.data.id),
      eq(providers.attentionAreaId, session.user.attentionAreaId),
    ),
  });

  if (!existing) {
    return { error: "Proveedor no encontrado en tu área" };
  }

  try {
    await db.update(providers)
      .set({
        name: result.data.name,
        isActive: result.data.isActive,
        updatedAt: new Date(),
      })
      .where(eq(providers.id, result.data.id));

    revalidatePath("/dashboard/configuracion");
    return { success: true };
  } catch (error) {
    console.error("Error updating provider:", error);
    return { error: "Error al actualizar el proveedor" };
  }
}
