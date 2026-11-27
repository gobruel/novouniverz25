"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Alert } from "@/components/ui/Alert";
import { LASTFM_RETURN_MESSAGES, parseLastfmReturn, type LastfmReturn } from "@/data/lastfm-messages";
import { refreshRemote } from "@/data/remote-store";
import { isSupabaseMode } from "@/lib/supabase";

/**
 * Lê o resultado da volta do Last.fm ("?lastfm=") uma vez, recarrega os dados
 * (a conexão acabou de mudar no banco) e tira o parâmetro da URL.
 */
export function useLastfmReturn(): LastfmReturn | null {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const [result] = useState(() => parseLastfmReturn(params.get("lastfm")));

  useEffect(() => {
    if (!params.has("lastfm")) return;
    if (isSupabaseMode) void refreshRemote();
    const next = new URLSearchParams(params.toString());
    next.delete("lastfm");
    const query = next.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  }, [params, pathname, router]);

  return result;
}

export function LastfmReturnNotice({ result, className }: { result: LastfmReturn | null; className?: string }) {
  if (!result) return null;
  const { tone, text } = LASTFM_RETURN_MESSAGES[result];
  return (
    <Alert tone={tone} className={className}>
      {text}
    </Alert>
  );
}
