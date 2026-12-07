"use client";
import { startTransition, useActionState, useState } from "react";
import { BotaoEnviar, CampoAreaTexto, CampoSelecao, CampoTexto } from "@/components/formulario";
import { Aviso } from "@/components/ui";
import { DURACAO_PADRAO, DURACOES } from "@/lib/pomodoro";
import type { EstadoFormulario } from "@/lib/validacao";
import { buscarHorarioLivre } from "./acoes";

const dataBr = (iso: string) => iso.split("-").reverse().join("/");
const semana = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString("pt-BR", { weekday: "short", timeZone: "UTC" });

export type CompromissoEditavel = {
  titulo?: string | null;
  data?: string;
  data_fim?: string;
  dia_inteiro?: boolean;
  inicio?: string;
  fim?: string;
  local?: string | null;
  descricao?: string | null;
  obra_id?: string | null;
};

export function FormularioCompromisso({
  acao,
  compromisso = {},
  obras,
  rotuloBotao,
}: {
  acao: (estado: EstadoFormulario, fd: FormData) => Promise<EstadoFormulario>;
  compromisso?: CompromissoEditavel;
  obras: { valor: string; rotulo: string }[];
  rotuloBotao: string;
}) {
  const [estado, enviar] = useActionState(acao, {});
  const [busca, buscar, buscando] = useActionState(buscarHorarioLivre, {});
  const [diaInteiro, setDiaInteiro] = useState(compromisso.dia_inteiro ?? false);
  const [data, setData] = useState(compromisso.data ?? "");
  const [dataFim, setDataFim] = useState(compromisso.data_fim ?? "");
  const [inicio, setInicio] = useState(compromisso.inicio ?? "");
  const [fim, setFim] = useState(compromisso.fim ?? "");
  const [duracao, setDuracao] = useState(String(DURACAO_PADRAO));
  const e = estado.erros ?? {};

  // Horário disponível: lê o Google Agenda na hora (seg a sex, no expediente) e preenche os campos com a opção escolhida
  function buscarHorario() {
    const fd = new FormData();
    fd.set("data", data);
    fd.set("duracao", duracao);
    startTransition(() => buscar(fd));
  }

  return (
    <form action={enviar} className="space-y-4" noValidate>
      {estado.erro && <Aviso>{estado.erro}</Aviso>}
      <CampoTexto nome="titulo" rotulo="Título" required defaultValue={compromisso.titulo ?? ""} erro={e.titulo} />
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="dia_inteiro" checked={diaInteiro} onChange={(x) => setDiaInteiro(x.target.checked)} className="size-4" />
        Dia inteiro
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <CampoTexto nome="data" rotulo="Data" type="date" required value={data} onChange={(x) => setData(x.target.value)} erro={e.data} />
        <CampoTexto nome="data_fim" rotulo="Data final" type="date" value={dataFim} onChange={(x) => setDataFim(x.target.value)} erro={e.data_fim} ajuda="Em branco: a mesma data." />
      </div>
      {!diaInteiro && (
        <>
          <div className="space-y-3 rounded-lg border border-borda p-3">
            <div className="flex flex-wrap items-end gap-3">
              <div className="w-40">
                <CampoSelecao
                  nome="duracao_busca"
                  rotulo="Duração"
                  opcoes={DURACOES.map((d) => ({ valor: String(d), rotulo: `${d} minutos` }))}
                  value={duracao}
                  onChange={(x) => setDuracao(x.target.value)}
                />
              </div>
              <button
                type="button"
                onClick={buscarHorario}
                disabled={buscando || !data}
                className="h-10 rounded-lg border border-borda px-4 text-sm font-medium transition hover:bg-superficie-2 disabled:opacity-50"
              >
                {buscando ? "Buscando…" : "Buscar horário disponível"}
              </button>
            </div>
            {busca.erro && <Aviso>{busca.erro}</Aviso>}
            {busca.aviso && <Aviso tipo="info">{busca.aviso}</Aviso>}
            {busca.opcoes &&
              (busca.opcoes.length === 0 ? (
                <Aviso>Nenhum horário livre nos próximos dias úteis. Escolha outro dia.</Aviso>
              ) : (
                <div className="space-y-1.5">
                  <p className="text-sm font-medium">Horários livres na sua agenda — clique para usar</p>
                  <div className="flex flex-wrap gap-2">
                    {busca.opcoes.map((o) => {
                      const escolhido = data === o.data && inicio === o.inicio && fim === o.fim;
                      return (
                        <button
                          key={`${o.data}${o.inicio}`}
                          type="button"
                          onClick={() => {
                            setData(o.data);
                            setDataFim("");
                            setInicio(o.inicio);
                            setFim(o.fim);
                          }}
                          className={`rounded-lg border px-3 py-1.5 text-sm transition ${escolhido ? "border-marca bg-marca/10" : "border-borda hover:bg-superficie-2"}`}
                        >
                          {semana(o.data)}, {dataBr(o.data)}, das {o.inicio} às {o.fim}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <CampoTexto nome="inicio" rotulo="Início" type="time" required value={inicio} onChange={(x) => setInicio(x.target.value)} erro={e.inicio} />
            <CampoTexto nome="fim" rotulo="Término" type="time" required value={fim} onChange={(x) => setFim(x.target.value)} erro={e.fim} />
          </div>
        </>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <CampoTexto nome="local" rotulo="Local" defaultValue={compromisso.local ?? ""} erro={e.local} />
        <CampoSelecao nome="obra_id" rotulo="Obra" opcoes={obras} vazio="— sem obra —" defaultValue={compromisso.obra_id ?? ""} erro={e.obra_id} ajuda="Fica só no sistema, não vai para o Google." />
      </div>
      <CampoAreaTexto nome="descricao" rotulo="Descrição" defaultValue={compromisso.descricao ?? ""} erro={e.descricao} />
      <BotaoEnviar>{rotuloBotao}</BotaoEnviar>
    </form>
  );
}
