"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { appSettings } from "@/db/schema";
import { requireAdmin, requireAuth } from "@/lib/auth/helpers";
import { appSettingSchema } from "@/lib/validation/schemas";

export async function updateAppSetting(key: string, value: string) {
  await requireAdmin();
  const parsed = appSettingSchema.safeParse({ key, value });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Configuración inválida" };
  const setting = parsed.data;

  try {
    const updatedAt = new Date();
    await db.insert(appSettings).values({ ...setting, updatedAt }).onConflictDoUpdate({
      target: appSettings.key,
      set: { value: setting.value, updatedAt },
    });

    revalidatePath("/dashboard/tickets/nuevo");
    revalidatePath("/dashboard/sistema");
    revalidatePath("/dashboard", "layout");
    return { success: true };
  } catch (error) {
    console.error("Error updating setting:", error);
    return { error: "Error al actualizar configuración" };
  }
}

/** Enlace de la base de conocimiento, visible para cualquier usuario autenticado. */
export async function getKnowledgeBaseUrlAction(): Promise<string | null> {
  await requireAuth();

  const setting = await db.query.appSettings.findFirst({
    where: eq(appSettings.key, "knowledge_base_url"),
    columns: { value: true },
  });
  // Un valor guardado antes de esta validación tampoco se usa como enlace si no es seguro.
  const parsed = appSettingSchema.safeParse({ key: "knowledge_base_url", value: setting?.value });
  return parsed.success ? parsed.data.value || null : null;
}
