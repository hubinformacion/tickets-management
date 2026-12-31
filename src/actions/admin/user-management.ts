"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { attentionAreas, users } from "@/db/schema";
import { requireAdmin } from "@/lib/auth/helpers";
import { toggleUserActiveSchema, updateUserRoleSchema } from "@/lib/validation/schemas";

export async function updateUserRole(userId: string, newRole: string, attentionAreaId?: number | null) {
  const session = await requireAdmin();
  const parsed = updateUserRoleSchema.safeParse({ userId, role: newRole, attentionAreaId });
  if (!parsed.success) {
    return { error: newRole === "agent" && !attentionAreaId ? "Se requiere un área de atención para el agente" : "Datos inválidos" };
  }
  const command = parsed.data;
  // La interfaz ya lo impide; evita quedarse sin acceso administrativo por una llamada directa.
  if (command.userId === session.user.id) return { error: "No puedes cambiar tu propio rol" };

  try {
    const areaId = command.role === "agent" ? command.attentionAreaId : null;
    if (areaId !== null) {
      const area = await db.query.attentionAreas.findFirst({ where: eq(attentionAreas.id, areaId), columns: { id: true } });
      if (!area) return { error: "Área de atención no encontrada" };
    }

    const updated = await db.update(users)
      .set({ role: command.role, attentionAreaId: areaId, updatedAt: new Date() })
      .where(eq(users.id, command.userId)).returning({ id: users.id });
    if (updated.length === 0) return { error: "Usuario no encontrado" };

    revalidatePath("/dashboard/usuarios");
    return { success: true };
  } catch (error) {
    console.error("Error updating role:", error);
    return { error: "Error al actualizar el rol" };
  }
}

/** Activa o desactiva una cuenta sin eliminar sus datos. */
export async function toggleUserActive(userId: string, isActive: boolean) {
  const session = await requireAdmin();
  const parsed = toggleUserActiveSchema.safeParse({ userId, isActive });
  if (!parsed.success) return { error: "Datos inválidos" };
  const command = parsed.data;
  if (command.userId === session.user.id && !command.isActive) {
    return { error: "No puedes desactivar tu propia cuenta" };
  }

  try {
    const now = new Date();
    const updated = await db.update(users).set({
      isActive: command.isActive,
      deactivatedAt: command.isActive ? null : now,
      deactivatedBy: command.isActive ? null : session.user.id,
      updatedAt: now,
    }).where(eq(users.id, command.userId)).returning({ id: users.id });
    if (updated.length === 0) return { error: "Usuario no encontrado" };

    revalidatePath("/dashboard/usuarios");
    return { success: true };
  } catch (error) {
    console.error("Error toggling user active status:", error);
    return { error: "Error al cambiar el estado del usuario" };
  }
}
