import { QUADRO_EQUIPE, QUADROS_EQUIPE } from "./equipe";
import { somarDias } from "./formato";

/**
 * Parede (RN-49z): a visão de post-its do quadro físico do gestor. Uma coluna por frente de obra,
 * na mesma ordem e com os mesmos nomes das listas do quadro "Obras do Grupo" no Trello; um post-it
 * por pendência aberta, com texto curto, responsável e prazo.
 */

/** Colunas fixas da parede, na ordem do quadro físico, e a obra do sistema que cada uma representa. */
export const COLUNAS_PAREDE = [
  { nome: "ANP", lista: "ANP", obra: "ANP" },
  { nome: "Senado Estrutura", lista: "SENADO-ESTRUTURA", obra: "SENADO-FEDERAL-BLOCO-14" },
  { nome: "NILLS", lista: "NILLS", obra: "LEVORSSE-NILLS" },
  { nome: "CEF-01", lista: "CEF-01", obra: "CANDANGOLANDIA" },
  { nome: "Manutenção", lista: "MANUTENÇÃO/LEVORSSE", obra: "LEVORSSE-MANUTENCAO" },
  { nome: "Senado Piso Elevado", lista: "SENADO-PISO ELEVADO", obra: "PISO-ELEVADO-PRODASEN" },
  { nome: "Senado Incêndio", lista: "SENADO_INCÊNDIO", obra: null },
  { nome: "PRF", lista: "PRF", obra: "PRF-RECANTO" },
  { nome: "Container", lista: "CONTAINER", obra: "LEVORSSE-CONTAINER" },
] as const;
export const COLUNA_GERAL = "Gerais";

/** Listas que não são pendência (encerradas ou descartadas). */
const LISTAS_FORA = new Set(["CONCLUIDOS/DESCARTES"]);

export type TarefaParede = {
  id: string;
  titulo: string;
  prazo: string | null;
  categoria: string | null;
  fonte: string;
  obra_id: string | null;
  ordem: boolean;
};

export type Cor = "vencido" | "perto" | "normal" | "sem-prazo";
export type PostIt = { id: string; titulo: string; prazo: string | null; cor: Cor; responsaveis: string[]; ordem: boolean };
export type ColunaParede = { nome: string; obraId: string | null; postIts: PostIt[] };

/** Situação do post-it pelo prazo: vencido, vence em até 3 dias, em dia ou sem prazo. */
export function corDoPrazo(prazo: string | null, hoje: string): Cor {
  if (!prazo) return "sem-prazo";
  if (prazo < hoje) return "vencido";
  if (prazo <= somarDias(hoje, 3)) return "perto";
  return "normal";
}

const listaDe = (categoria: string | null) => {
  const [quadro, lista] = (categoria ?? "").split(" › ");
  return lista && (QUADROS_EQUIPE as readonly string[]).includes(quadro) ? { quadro, lista } : null;
};

/**
 * Entra na parede: tarefa do sistema, cartão dos quadros da equipe (fora das listas encerradas) ou
 * ordem do gestor. Cartões dos quadros pessoais (estudos, metas, anotações) ficam de fora.
 */
export function entraNaParede(t: TarefaParede): boolean {
  if (t.ordem || t.fonte === "manual") return true;
  const l = listaDe(t.categoria);
  return !!l && !LISTAS_FORA.has(l.lista);
}

/** Distribui as pendências nas colunas. Obra do sistema vale mais que a lista do Trello; sem nenhuma das duas, vai para Gerais. */
export function montarParede(
  tarefas: TarefaParede[],
  obras: { id: string; codigo: string }[],
  responsaveis: Map<string, string[]>,
  hoje: string,
): ColunaParede[] {
  const idDaObra = new Map(obras.map((o) => [o.codigo, o.id]));
  const colunas: ColunaParede[] = COLUNAS_PAREDE.map((c) => ({ nome: c.nome, obraId: c.obra ? (idDaObra.get(c.obra) ?? null) : null, postIts: [] }));
  const geral: ColunaParede = { nome: COLUNA_GERAL, obraId: null, postIts: [] };
  const porObra = new Map(COLUNAS_PAREDE.map((c, i) => [c.obra ? idDaObra.get(c.obra) : undefined, colunas[i]] as const).filter(([id]) => id));
  const porLista = new Map<string, ColunaParede>(COLUNAS_PAREDE.map((c, i) => [c.lista, colunas[i]]));

  for (const t of tarefas) {
    if (!entraNaParede(t)) continue;
    const l = listaDe(t.categoria);
    const coluna = (t.obra_id && porObra.get(t.obra_id)) || (l?.quadro === QUADRO_EQUIPE && porLista.get(l.lista)) || geral;
    coluna.postIts.push({ id: t.id, titulo: t.titulo, prazo: t.prazo, cor: corDoPrazo(t.prazo, hoje), responsaveis: responsaveis.get(t.id) ?? [], ordem: t.ordem });
  }
  // Dentro da coluna: vencidos primeiro, depois pelo prazo; sem prazo no fim
  const chave = (p: PostIt) => p.prazo ?? "9999-12-31";
  for (const c of [...colunas, geral]) c.postIts.sort((a, b) => chave(a).localeCompare(chave(b)));
  // Coluna vazia de obra que não está no sistema não ocupa a parede
  return [...colunas.filter((c) => c.postIts.length > 0 || c.obraId), geral];
}
