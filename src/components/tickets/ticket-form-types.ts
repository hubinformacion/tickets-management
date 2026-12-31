/** Datos mínimos que recibe el formulario de ticket nuevo. */
export interface TicketFormUser {
  id: string;
  name: string;
  email: string;
  image?: string | null;
}

export interface TicketFormCategory {
  id: number;
  name: string;
  description: string | null;
  attentionAreaId?: number | null;
  subcategories: Array<{
    id: number;
    name: string;
    description: string | null;
  }>;
}

export interface TicketFormArea {
  id: number;
  name: string;
  slug: string;
  isAcceptingTickets: boolean;
}
