import { describe, expect, it } from "vitest";
import { linkDemandar } from "./demandar";
import { demandarObraSchema, validar } from "./validacao";

const OBRA = "6f1c2d3e-4a5b-4c6d-8e7f-001122334455";

describe("Demandar de qualquer tela (RN-49x)", () => {
  it("leva a tela de origem para voltar", () => {
    expect(linkDemandar("/equipe")).toBe("/demandar?de=%2Fequipe");
  });

  it("na ficha da obra já escolhe a obra", () => {
    const url = new URLSearchParams(linkDemandar(`/obras/${OBRA}/tarefas`).split("?")[1]);
    expect(url.get("obra")).toBe(OBRA);
    expect(url.get("de")).toBe(`/obras/${OBRA}/tarefas`);
  });

  it("fora de uma obra não escolhe obra", () => {
    expect(linkDemandar("/obras")).not.toContain("obra=");
  });

  it("obra é opcional: vazio vira demanda geral", () => {
    expect(validar(demandarObraSchema, { obra_id: "" }).dados).toEqual({ obra_id: null });
    expect(validar(demandarObraSchema, { obra_id: OBRA }).dados).toEqual({ obra_id: OBRA });
    expect(validar(demandarObraSchema, { obra_id: "x" }).erros).toHaveProperty("obra_id");
  });
});
