import {
  PROVIDER_TICKET_PRIORITY_LABELS, PROVIDER_TICKET_PRIORITY_STYLES, PROVIDER_TICKET_STATUS_LABELS,
} from "@/lib/constants/tickets";
import { cn } from "@/lib/utils/cn";
import type { ProviderTicketPriority, ProviderTicketStatus } from "@/types";

export function ProviderTicketStatusBadge({ status }: { status: ProviderTicketStatus }) {
  const label = PROVIDER_TICKET_STATUS_LABELS[status] || status;
  return (
    <div
      className={cn(
        "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium",
        status === "en_proceso"
          ? "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400"
          : "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400"
      )}
    >
      {label}
    </div>
  );
}

export function ProviderTicketPriorityBadge({ priority }: { priority: string | null }) {
  if (!priority) {
    return <span className="text-muted-foreground text-sm">—</span>;
  }
  const label = PROVIDER_TICKET_PRIORITY_LABELS[priority as ProviderTicketPriority] || priority;
  const style = PROVIDER_TICKET_PRIORITY_STYLES[priority as ProviderTicketPriority] || "";
  return (
    <div className={cn("inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium", style)}>
      {label}
    </div>
  );
}
