/** Fila de la lista con sus relaciones, tal como la entrega la consulta paginada. */
export interface ProviderTicketRow {
  id: number;
  externalCode: string;
  title: string;
  requestDate: string;
  description: string;
  status: string;
  priority: string | null;
  providerId: number;
  ticketId: number | null;
  completionDate: string | null;
  attentionAreaId: number;
  requestedById: string;
  createdById: string;
  createdAt: Date;
  updatedAt: Date;
  provider: {
    id: number;
    name: string;
  };
  requestedBy: {
    id: string;
    name: string;
    email: string;
    image: string | null;
  };
  ticket: {
    id: number;
    ticketCode: string;
    title: string;
  } | null;
}
