import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";
import { hojeSP } from "@/lib/formato";
import { montarParede, type Cor } from "@/lib/parede";
import { exigirSessaoCompleta } from "@/lib/sessao";

export const metadata: Metadata = { title: "Parede" };

/** Cores de post-it de papel: valem igual no tema claro e no escuro, como na parede de verdade. */
const COR: Record<Cor, string> = {
  vencido: "bg-[#ffb07a] text-[#3a1604]",
  perto: "bg-[#f4f06a] text-[#2b2a05]",
  normal: "bg-[#e6f2b8] text-[#232a10]",
  "sem-prazo": "bg-[#f5f5f0] text-[#26261f]",
};
const LEGENDA: { cor: Cor; texto: string }[] = [
  { cor: "vencido", texto: "Vencido" },
  { cor: "perto", texto: "Vence em até 3 dias" },
  { cor: "normal", texto: "Em dia" },
  { cor: "sem-prazo", texto: "Sem prazo" },
];

const ddmm = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;

/**
 * Parede (RN-49z): o quadro de post-its do gestor, montado sozinho com as pendências do sistema e
 * dos quadros da equipe no Trello. Uma coluna por frente; clicar no post-it abre a tarefa
 * (Delegar / repassar, Concluir); o + da coluna abre o Demandar já na obra.
 */
export default async function PaginaParede() {
  const { supabase } = await exigirSessaoCompleta();
  const [{ data: tarefas }, { data: obras }] = await Promise.all([
    supabase
      .from("tarefas")
      .select("id, titulo, prazo, categoria, fonte, obra_id, ordem_tipo, pessoas:responsavel_id(nome), tarefa_membros(trello_membros(nome))")
      .not("status", "in", "(concluida,cancelada)")
      .range(0, 1999),
    supabase.from("obras").select("id, codigo").is("arquivado_em", null),
  ]);
  const responsaveis = new Map(
    (tarefas ?? []).map((t) => {
      const doTrello = t.tarefa_membros.map((m) => m.trello_membros.nome);
      return [t.id, doTrello.length ? doTrello : t.pessoas?.nome ? [t.pessoas.nome] : []];
    }),
  );
  const colunas = montarParede(
    (tarefas ?? []).map((t) => ({ id: t.id, titulo: t.titulo, prazo: t.prazo, categoria: t.categoria, fonte: t.fonte, obra_id: t.obra_id, ordem: t.ordem_tipo !== null })),
    obras ?? [],
    responsaveis,
    hojeSP(),
  );
  const total = colunas.reduce((s, c) => s + c.postIts.length, 0);
  const vencidos = colunas.reduce((s, c) => s + c.postIts.filter((p) => p.cor === "vencido").length, 0);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Parede</h1>
          <p className="text-sm text-suave">
            {total} pendências em {colunas.length} frentes · {vencidos} vencidas. Clique no post-it para delegar, repassar ou concluir.
          </p>
        </div>
        <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-suave" aria-label="Legenda">
          {LEGENDA.map((l) => (
            <li key={l.cor} className="flex items-center gap-1.5">
              <span className={`inline-block size-3 rounded-sm ${COR[l.cor]}`} aria-hidden="true" />
              {l.texto}
            </li>
          ))}
        </ul>
      </div>

      <div className="-mx-4 scroll-px-4 overflow-x-auto px-4 pb-4 sm:-mx-6 sm:scroll-px-6 sm:px-6" style={{ scrollSnapType: "x proximity" }}>
        <div className="flex items-start gap-4">
          {colunas.map((c) => (
            <section key={c.nome} className="w-56 shrink-0 space-y-3" style={{ scrollSnapAlign: "start" }} aria-label={c.nome}>
              <div className="flex min-h-[5.5rem] items-start justify-between gap-2 rounded-sm bg-[#c8102e] px-3 py-3 text-white shadow-md">
                <div className="min-w-0">
                  <h2 className="text-lg font-extrabold uppercase leading-tight [overflow-wrap:anywhere]">{c.nome}</h2>
                  <p className="text-xs opacity-80">{c.postIts.length} {c.postIts.length === 1 ? "pendência" : "pendências"}</p>
                </div>
                <Link
                  href={`/demandar?de=%2Fparede${c.obraId ? `&obra=${c.obraId}` : ""}`}
                  className="inline-flex size-8 shrink-0 items-center justify-center rounded-md bg-white/20 text-white transition hover:bg-white/35"
                  title={`Demandar em ${c.nome}`}
                  aria-label={`Demandar em ${c.nome}`}
                >
                  <Plus className="size-4" />
                </Link>
              </div>
              {c.postIts.length === 0 && <p className="px-1 text-xs text-suave">Nada pendente.</p>}
              {c.postIts.map((p, i) => (
                <Link
                  key={p.id}
                  href={`/tarefas/${p.id}`}
                  className={`block rounded-sm px-3 py-2.5 text-sm leading-snug shadow-md transition hover:-translate-y-0.5 hover:shadow-lg motion-reduce:transition-none ${COR[p.cor]} ${i % 2 ? "rotate-[0.6deg]" : "-rotate-[0.6deg]"}`}
                >
                  <span className="line-clamp-4 font-medium">{p.titulo}</span>
                  <span className="mt-1.5 flex items-center justify-between gap-x-2 text-xs opacity-80">
                    <span className="min-w-0 truncate">{p.responsaveis.join(", ") || "sem responsável"}</span>
                    {p.prazo && <span className="whitespace-nowrap font-semibold">{p.cor === "vencido" ? `venceu ${ddmm(p.prazo)}` : ddmm(p.prazo)}</span>}
                  </span>
                  {p.ordem && <span className="mt-1 block text-[11px] font-semibold opacity-70">Ordem sua</span>}
                </Link>
              ))}
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
