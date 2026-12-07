"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Send } from "lucide-react";
import { linkDemandar } from "@/lib/demandar";

/**
 * "Demandar" no cabeçalho (RN-49x): de qualquer tela o gestor cria um cartão para a equipe.
 * Leva a tela de origem (para voltar) e, na ficha de uma obra, já escolhe a obra.
 */
export function BotaoDemandar() {
  const caminho = usePathname();
  if (caminho === "/demandar") return null;
  return (
    <Link
      href={linkDemandar(caminho)}
      className="ml-auto inline-flex h-10 shrink-0 items-center gap-2 rounded-lg bg-marca px-3 text-sm font-medium text-white transition hover:opacity-90"
      title="Criar cartão no Trello para alguém da equipe"
    >
      <Send className="size-4" aria-hidden="true" />
      <span className="hidden sm:inline">Demandar</span>
      <span className="sr-only sm:hidden">Demandar</span>
    </Link>
  );
}
