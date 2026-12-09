import type { Metadata } from "next";
import Link from "next/link";
import { Aviso, Cartao } from "@/components/ui";
import { PRIORIDADES } from "@/lib/cartao-acao";
import { exigirSessaoCompleta } from "@/lib/sessao";
import { lerQuadros } from "../mesa/detalhe";
import { FormularioDelegar } from "../mesa/formularios";
import { demandar } from "../tarefas/acoes-comando";

export const metadata: Metadata = { title: "Demandar" };

/**
 * "Demandar" (RN-49x): atalho do cabeçalho, disponível em qualquer tela. Cria a ordem e o cartão
 * no quadro da equipe com o responsável, sem sair do que o gestor estava analisando.
 */
export default async function PaginaDemandar({ searchParams }: PageProps<"/demandar">) {
  const { de, obra } = await searchParams;
  const voltar = typeof de === "string" && de.startsWith("/") && !de.startsWith("//") ? de : "/";
  const { supabase } = await exigirSessaoCompleta();
  const [{ data: membros }, { data: obras }, { quadros, falha }] = await Promise.all([
    supabase.from("trello_membros").select("id, nome").order("nome"),
    supabase.from("obras").select("id, codigo, nome").is("arquivado_em", null).order("codigo"),
    lerQuadros(),
  ]);
  const listaObras = (obras ?? []).map((o) => ({ valor: o.id, rotulo: `${o.codigo} — ${o.nome}` }));
  const obraInicial = typeof obra === "string" && listaObras.some((o) => o.valor === obra) ? obra : undefined;

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div>
        <Link href={voltar} className="text-sm text-suave hover:text-texto">
          ← Voltar
        </Link>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight">Demandar</h1>
        <p className="text-sm text-suave">Cria o cartão no quadro da equipe com o responsável. A demanda entra no Controle de ordens.</p>
      </div>
      <Cartao>
        {falha ? (
          <Aviso>{falha}</Aviso>
        ) : (
          <FormularioDelegar
            acao={demandar}
            quadros={quadros}
            membros={(membros ?? []).map((m) => ({ valor: m.id, rotulo: m.nome }))}
            prioridades={PRIORIDADES.map((p) => ({ valor: p.valor, rotulo: p.rotulo }))}
            tituloInicial=""
            obras={listaObras}
            obraInicial={obraInicial}
            rotulo="Demandar"
          />
        )}
      </Cartao>
    </div>
  );
}
