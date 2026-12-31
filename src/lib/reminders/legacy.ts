import { db } from "@/db";
import { tickets, users, satisfactionSurveys, attentionAreas } from "@/db/schema";
import { lte, and, eq, gte, isNull } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getWeekdayCutoff, canSendSurveyReminder } from "@/lib/reminders/schedule";
import { PRODUCTION_REMINDER_START_AT } from "@/lib/reminders/production-rollout";
import { sendSurveyReminderEmail } from "@/lib/email/send-emails";


/**
 * Flujo anterior conservado hasta activar explícitamente la cola y su tabla adicional.
 * Comparte el plazo sin fines de semana y el corte fijo para no recuperar cierres históricos.
 */
export async function runLegacySurveyReminders(request: Request) {
  try {
    const authHeader = request.headers.get('authorization');
    const cronSecret = process.env.CRON_SECRET;

    if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const now = new Date();
    if (!canSendSurveyReminder(now)) {
      return NextResponse.json({ success: true, count: 0 });
    }
    const lowerBound = new Date(PRODUCTION_REMINDER_START_AT);
    const upperBound = getWeekdayCutoff(now);

    // Tickets vencidos desde la activación, sin encuesta ni recordatorio anterior.
    const candidates = await db
      .select({
        id: tickets.id,
        ticketCode: tickets.ticketCode,
        title: tickets.title,
        closedAt: tickets.closedAt,
        createdById: tickets.createdById,
        attentionAreaId: tickets.attentionAreaId,
        emailThreadId: tickets.emailThreadId,
        initialMessageId: tickets.initialMessageId,
      })
      .from(tickets)
      .leftJoin(satisfactionSurveys, eq(satisfactionSurveys.ticketId, tickets.id))
      .where(
        and(
          eq(tickets.status, 'resolved'),
          gte(tickets.closedAt, lowerBound),
          lte(tickets.closedAt, upperBound),
          isNull(satisfactionSurveys.id),
          isNull(tickets.surveyReminderSentAt)
        )
      );

    if (candidates.length === 0) {
      return NextResponse.json({
        success: true,
        message: 'No tickets to send survey reminders',
        count: 0,
      });
    }

    let sentCount = 0;

    for (const ticket of candidates) {
      if (!canSendSurveyReminder(new Date())) break;
      try {
        // Consultar creador, agentes y área en paralelo.
        const [creator, agents, attentionArea] = await Promise.all([
          db.query.users.findFirst({
            where: eq(users.id, ticket.createdById),
            columns: { name: true, email: true, isActive: true },
          }),
          db.select({ email: users.email })
            .from(users)
            .where(
              and(
                eq(users.role, 'agent'),
                eq(users.attentionAreaId, ticket.attentionAreaId!),
                eq(users.isActive, true)
              )
            ),
          db.query.attentionAreas.findFirst({
            where: eq(attentionAreas.id, ticket.attentionAreaId!),
            columns: { name: true },
          }),
        ]);

        if (!creator?.isActive) continue;

        const agentEmails = agents.map(a => a.email);

        if (!canSendSurveyReminder(new Date())) break;
        const emailResult = await sendSurveyReminderEmail({
          ticketId: ticket.id,
          ticketCode: ticket.ticketCode,
          title: ticket.title,
          creatorEmail: creator.email,
          creatorName: creator.name,
          agentEmails,
          watcherEmails: [],
          attentionAreaName: attentionArea?.name || 'Hub de Información',
          closedAt: ticket.closedAt!,
          emailThreadId: ticket.emailThreadId,
          initialMessageId: ticket.initialMessageId,
        });

        if (!emailResult.success) {
          console.error("No se envió el recordatorio; permanece pendiente", { ticketId: ticket.id });
          continue;
        }

        // Marcar como enviado solo después de confirmar el resultado del correo
        await db.update(tickets)
          .set({ surveyReminderSentAt: now })
          .where(eq(tickets.id, ticket.id));

        sentCount++;
      } catch (emailError) {
        console.error(`Failed to send survey reminder for ticket ${ticket.ticketCode}:`, emailError);
      }
    }

    console.info("Recordatorios de encuesta enviados", { enviados: sentCount, candidatos: candidates.length });

    return NextResponse.json({
      success: true,
      message: `Sent ${sentCount} survey reminder(s)`,
      count: sentCount,
      candidates: candidates.length,
    });
  } catch (error) {
    console.error('Error in survey-reminder cron job:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
