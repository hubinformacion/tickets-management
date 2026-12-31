import sanitizeHtml from "sanitize-html";

const COLOR_PATTERNS = [
  /^#[0-9a-f]{3,8}$/i,
  /^rgba?\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}\s*(?:,\s*[\d.]+\s*)?\)$/i,
];

/**
 * Limpia el HTML de TipTap antes de insertarlo en un correo.
 * Conserva únicamente el formato que ofrece el editor; el contenido original de la BD no cambia.
 */
export function sanitizeRichText(html: string): string {
  return sanitizeHtml(html, {
    allowedTags: [
      "p", "br", "hr", "strong", "b", "em", "i", "u", "s", "code", "pre",
      "h1", "h2", "h3", "ul", "ol", "li", "blockquote", "a", "span",
    ],
    allowedAttributes: { a: ["href", "target", "rel"], ol: ["start"], span: ["style"] },
    allowedStyles: { span: { color: COLOR_PATTERNS } },
    allowedSchemes: ["http", "https", "mailto", "tel"],
    allowProtocolRelative: false,
    transformTags: { a: sanitizeHtml.simpleTransform("a", { target: "_blank", rel: "noopener noreferrer" }) },
  });
}
