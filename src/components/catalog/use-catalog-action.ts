"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

export interface CatalogResult {
  success?: boolean;
  error?: string;
}

interface CatalogActionOptions {
  successMessage?: string;
  onSuccess?: () => void;
}

/** Ejecuta una acción del catálogo, informa el resultado y actualiza la página. */
export function useCatalogAction() {
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  const run = (action: () => Promise<CatalogResult>, { successMessage, onSuccess }: CatalogActionOptions = {}) => {
    startTransition(async () => {
      const result = await action();
      if (result.error) {
        toast.error(result.error);
        return;
      }
      if (successMessage) toast.success(successMessage);
      onSuccess?.();
      router.refresh();
    });
  };

  return { isPending, run };
}
