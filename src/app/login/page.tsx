import { auth } from "@/lib/auth/server";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/auth/login-form";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Iniciar sesión",
};

interface LoginPageProps {
  searchParams: Promise<{ error?: string | string[] }>;
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (session?.user.isActive) {
    redirect("/dashboard");
  }

  const { error } = await searchParams;

  return (
    <LoginForm
      accountInactive={Boolean(session?.user)}
      domainNotAllowed={error === "email_domain_not_allowed"}
    />
  );
}
