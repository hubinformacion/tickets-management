/** Códigos de las áreas fijas. Cada uno tiene su propio formulario y validación de tickets. */
export const ATTENTION_AREA_SLUGS = ["TSI", "DIF", "FED"] as const;

export function isAttentionAreaSlug(slug: string): slug is typeof ATTENTION_AREA_SLUGS[number] {
  return ATTENTION_AREA_SLUGS.some(value => value === slug);
}
