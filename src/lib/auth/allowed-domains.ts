/** Dominios de correo admitidos para cuentas nuevas. Vacío: sin restricción en la aplicación. */
function getAllowedEmailDomains(): string[] {
  return (process.env.ALLOWED_EMAIL_DOMAINS ?? "")
    .split(",")
    .map(domain => domain.trim().toLowerCase().replace(/^@/, ""))
    .filter(Boolean);
}

/** Compara el dominio completo: un subdominio o un sufijo parecido no se admite implícitamente. */
export function isEmailDomainAllowed(email: string | null | undefined): boolean {
  const domains = getAllowedEmailDomains();
  if (domains.length === 0) return true;
  const domain = email?.toLowerCase().split("@").at(-1);
  return domain !== undefined && domains.includes(domain);
}
