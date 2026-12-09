import { describe, expect, it } from "vitest";
import { COLUNA_GERAL, corDoPrazo, entraNaParede, montarParede, type TarefaParede } from "./parede";

const HOJE = "2026-12-09";
const OBRAS = [
  { id: "o-anp", codigo: "ANP" },
  { id: "o-nills", codigo: "LEVORSSE-NILLS" },
  { id: "o-cef", codigo: "CANDANGOLANDIA" },
];
const t = (parcial: Partial<TarefaParede>): TarefaParede => ({ id: "x", titulo: "T", prazo: null, categoria: null, fonte: "manual", obra_id: null, ordem: false, ...parcial });
const coluna = (cols: ReturnType<typeof montarParede>, nome: string) => cols.find((c) => c.nome === nome)!;

describe("Parede (RN-49z)", () => {
  it("cor pelo prazo: vencido, até 3 dias, em dia, sem prazo", () => {
    expect(corDoPrazo("2026-12-08", HOJE)).toBe("vencido");
    expect(corDoPrazo("2026-12-09", HOJE)).toBe("perto");
    expect(corDoPrazo("2026-12-12", HOJE)).toBe("perto");
    expect(corDoPrazo("2026-12-13", HOJE)).toBe("normal");
    expect(corDoPrazo(null, HOJE)).toBe("sem-prazo");
  });

  it("cartão da lista do Trello cai na coluna da frente", () => {
    const cols = montarParede([t({ id: "a", fonte: "trello", categoria: "Obras do Grupo - C.SALLES › CEF-01" })], OBRAS, new Map(), HOJE);
    expect(coluna(cols, "CEF-01").postIts.map((p) => p.id)).toEqual(["a"]);
  });

  it("obra do sistema vale mais que a lista", () => {
    const cols = montarParede([t({ id: "a", fonte: "trello", obra_id: "o-nills", categoria: "Obras do Grupo - C.SALLES › BACKLOG/Gerais" })], OBRAS, new Map(), HOJE);
    expect(coluna(cols, "NILLS").postIts).toHaveLength(1);
  });

  it("sem obra e sem lista de frente vai para Gerais; Gestão empresarial também", () => {
    const cols = montarParede(
      [t({ id: "a" }), t({ id: "b", fonte: "trello", categoria: "Gestão empresarial › A fazer" })],
      OBRAS,
      new Map(),
      HOJE,
    );
    expect(coluna(cols, COLUNA_GERAL).postIts.map((p) => p.id).sort()).toEqual(["a", "b"]);
  });

  it("cartões de quadros pessoais e da lista de concluídos ficam de fora; ordem do gestor sempre entra", () => {
    expect(entraNaParede(t({ fonte: "trello", categoria: "Metas 2026 › Fé" }))).toBe(false);
    expect(entraNaParede(t({ fonte: "trello", categoria: "Obras do Grupo - C.SALLES › CONCLUIDOS/DESCARTES" }))).toBe(false);
    expect(entraNaParede(t({ fonte: "trello", categoria: "tarefas › Hoje", ordem: true }))).toBe(true);
  });

  it("vencidos primeiro, sem prazo no fim, com os responsáveis", () => {
    const cols = montarParede(
      [t({ id: "sem", obra_id: "o-anp" }), t({ id: "depois", obra_id: "o-anp", prazo: "2026-12-20" }), t({ id: "venc", obra_id: "o-anp", prazo: "2026-12-01" })],
      OBRAS,
      new Map([["venc", ["Pedro"]]]),
      HOJE,
    );
    const anp = coluna(cols, "ANP").postIts;
    expect(anp.map((p) => p.id)).toEqual(["venc", "depois", "sem"]);
    expect(anp[0]).toMatchObject({ cor: "vencido", responsaveis: ["Pedro"] });
  });

  it("frente sem obra no sistema e sem pendência não ocupa a parede", () => {
    const cols = montarParede([], OBRAS, new Map(), HOJE);
    expect(cols.map((c) => c.nome)).toEqual(["ANP", "NILLS", "CEF-01", COLUNA_GERAL]);
  });
});
