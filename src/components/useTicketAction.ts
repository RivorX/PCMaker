"use client";

import { useRef, useState } from "react";
import type { ServiceApiError } from "@/types/api";

export function useTicketAction(id: string, reload: () => void) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const submitting = useRef(false);
  async function submit(action: string, body: object, method = "PATCH") {
    if (submitting.current) return;
    submitting.current = true; setPending(true); setError(null);
    try {
      const response = await fetch(`/api/v1/service-tickets/${id}/${action}`, {
        method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
      });
      if (!response.ok) {
        const result: ServiceApiError = await response.json();
        setError(result.message || "Nie udało się zapisać zmiany.");
      } else reload();
    } catch { setError("Nie udało się potwierdzić zapisu. Odśwież szczegóły przed ponowieniem."); }
    finally { submitting.current = false; setPending(false); }
  }
  return { pending, error, submit };
}
