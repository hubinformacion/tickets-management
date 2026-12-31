import { and, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";

interface NotificationRecipients {
  agentEmails: string[];
  watcherEmails: string[];
}

/** Agentes del área y observadores de un ticket. Excluye siempre las cuentas desactivadas. */
export async function getNotificationRecipients(
  attentionAreaId: number,
  watcherIds: string[] | null,
): Promise<NotificationRecipients> {
  const [agents, watchers] = await Promise.all([
    db.select({ email: users.email }).from(users).where(and(
      eq(users.role, "agent"),
      eq(users.attentionAreaId, attentionAreaId),
      eq(users.isActive, true),
    )),
    watcherIds?.length
      ? db.select({ email: users.email }).from(users)
        .where(and(inArray(users.id, watcherIds), eq(users.isActive, true)))
      : Promise.resolve([]),
  ]);

  return {
    agentEmails: agents.map(agent => agent.email),
    watcherEmails: watchers.map(watcher => watcher.email),
  };
}
