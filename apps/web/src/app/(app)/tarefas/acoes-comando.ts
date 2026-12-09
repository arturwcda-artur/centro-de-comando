"use server";
import { criarCartaoNoQuadro, repassarCartaoTrello } from "@cc/integrations/src/escrita.js";
import { revalidatePath } from "next/cache";
import type { z } from "zod";
import { redirect } from "next/navigation";
import { QUADROS_EQUIPE } from "@/lib/equipe";
import { hojeSP } from "@/lib/formato";
import { adiamentoValido, descricaoNaoSeAplica } from "@/lib/mesa-acoes";
import { UUID } from "@/lib/obras";
import { exigirSessaoCompleta } from "@/lib/sessao";
import { delegarSchema, demandarObraSchema, mensagemDoBanco, repassarSchema, naoSeAplicaSchema, validar, type EstadoFormulario } from "@/lib/validacao";
import { atualizarSituacaoDoProblema } from "@/lib/problemas-situacao";
import { criarLembreteDeAcao } from "../agenda/acoes";

/**
 * Os 4 botões de comando na tarefa (Doutrina do Centro de Comando, RN-49q): Fazer eu, Delegar,
 * Adiar e Não se aplica mais. Valem para tarefa criada no sistema e ainda aberta.
 * Nada vai para o Trello sem o clique em Delegar.
 */

type Cliente = Awaited<ReturnType<typeof exigirSessaoCompleta>>["supabase"];

async function tarefaAberta(supabase: Cliente, id: string) {
  const { data } = await supabase.from("tarefas").select("id, titulo, descricao, obra_id, problema_id, fonte, status, trello_cartao_id").eq("id", id).maybeSingle();
  if (!data) return { erro: "Tarefa não encontrada." } as const;
  if (data.fonte !== "manual") return { erro: "Esta tarefa já é um cartão no Trello." } as const;
  if (data.status === "concluida" || data.status === "cancelada") return { erro: "Esta tarefa já foi encerrada." } as const;
  return { tarefa: data } as const;
}

/** Ação 5W2H: a situação do problema acompanha (RN-49h). */
async function acompanharProblema(supabase: Cliente, problemaId: string | null) {
  if (!problemaId) return;
  await atualizarSituacaoDoProblema(supabase, problemaId);
  revalidatePath(`/problemas/${problemaId}`);
  revalidatePath("/problemas");
}

function revalidar(id: string) {
  revalidatePath(`/tarefas/${id}`);
  revalidatePath("/tarefas");
  revalidatePath("/meu-dia");
  revalidatePath("/");
}

/** "Fazer eu": a tarefa passa para o gestor e ganha um horário reservado na Agenda dele. */
export async function fazerEu(id: string, estado: EstadoFormulario, fd: FormData): Promise<EstadoFormulario> {
  if (!UUID.test(id)) return { erro: "Tarefa inválida." };
  const { supabase } = await exigirSessaoCompleta();
  const r = await tarefaAberta(supabase, id);
  if ("erro" in r) return { erro: r.erro };
  const resultado = await criarLembreteDeAcao(id, estado, fd);
  if (!resultado.ok) return resultado;
  const { data: eu } = await supabase.from("pessoas").select("id").eq("eh_usuario", true).is("arquivado_em", null).limit(1).maybeSingle();
  await supabase.from("tarefas").update({ responsavel_id: eu?.id ?? null, ordem_tipo: "comigo", ordem_em: new Date().toISOString() }).eq("id", id);
  revalidar(id);
  return { ok: true, mensagem: `${resultado.mensagem} A tarefa ficou com você.` };
}

/**
 * "Delegar": a própria tarefa vira cartão no quadro da equipe, com o título e a descrição digitados
 * pelo gestor. Daí em diante ela acompanha o cartão: concluir no Trello fecha a tarefa.
 * Cartão espelho antigo do quadro pessoal (até 27/11/2026) muda de quadro em vez de duplicar.
 */
export async function delegarTarefa(id: string, _: EstadoFormulario, fd: FormData): Promise<EstadoFormulario> {
  if (!UUID.test(id)) return { erro: "Tarefa inválida." };
  const { supabase } = await exigirSessaoCompleta();
  const { dados, erros } = validar(delegarSchema, fd);
  if (!dados) return { erros };
  const resultado = await delegarNoTrello(supabase, id, dados);
  if (!resultado.ok) return resultado;
  redirect(`/tarefas/${id}`);
}

type DadosDelegar = z.output<typeof delegarSchema>;

/** Checa se o Trello aceita gravação agora (credenciais no servidor e autorização no conector). */
async function trelloGravavel(supabase: Cliente): Promise<{ chave: string; token: string } | { erro: string }> {
  const { TRELLO_API_KEY, TRELLO_TOKEN } = process.env;
  if (!TRELLO_API_KEY || !TRELLO_TOKEN) return { erro: "Gravação no Trello ainda não configurada no servidor." };
  const { data: conector } = await supabase.from("conectores").select("modo, escrita_autorizada_em").eq("ferramenta", "trello").maybeSingle();
  if (conector?.modo !== "leitura_escrita" || !conector.escrita_autorizada_em) return { erro: "Gravação no Trello não autorizada." };
  return { chave: TRELLO_API_KEY, token: TRELLO_TOKEN };
}

/** Núcleo do Delegar: cria o cartão no quadro da equipe e liga a tarefa a ele. */
async function delegarNoTrello(supabase: Cliente, id: string, dados: DadosDelegar): Promise<EstadoFormulario & { url?: string }> {
  const nomeQuadro = QUADROS_EQUIPE[dados.quadro];
  if (!nomeQuadro) return { erros: { quadro: "Escolha o quadro." } };

  const cred = await trelloGravavel(supabase);
  if ("erro" in cred) return { erro: cred.erro };
  const { chave: TRELLO_API_KEY, token: TRELLO_TOKEN } = cred;

  const r = await tarefaAberta(supabase, id);
  if ("erro" in r) return { erro: r.erro };
  const { data: membro } = await supabase.from("trello_membros").select("id, id_externo, nome, pessoa_id").eq("id", dados.membro).maybeSingle();
  if (!membro) return { erros: { membro: "Pessoa não encontrada no Trello." } };

  const { data: operacao } = await supabase
    .from("operacoes_externas")
    .insert({ ferramenta: "trello", operacao: "criar", entidade: "tarefas", registro_id: id, id_externo: "novo" })
    .select("id")
    .single();
  let novo: Awaited<ReturnType<typeof criarCartaoNoQuadro>>;
  try {
    novo = await criarCartaoNoQuadro(
      { chave: TRELLO_API_KEY, token: TRELLO_TOKEN },
      { nomeQuadro, idLista: dados.lista, titulo: dados.titulo, descricao: dados.descricao ?? undefined, prazo: dados.prazo, idMembro: membro.id_externo, prioridade: dados.prioridade, idCartaoExistente: r.tarefa.trello_cartao_id },
    );
  } catch (e) {
    const detalhe = e instanceof Error ? e.message : "Falha no Trello";
    if (operacao) await supabase.from("operacoes_externas").update({ status: "erro", erro: detalhe.slice(0, 500), executado_em: new Date().toISOString() }).eq("id", operacao.id);
    return { erro: "Não foi possível criar o cartão no Trello agora." };
  }
  if (operacao) await supabase.from("operacoes_externas").update({ status: "sucesso", id_externo: novo.id, detalhe: novo.url, executado_em: new Date().toISOString() }).eq("id", operacao.id);

  // A tarefa passa a ser o espelho do cartão: a sincronização atualiza esta mesma linha
  const { error } = await supabase
    .from("tarefas")
    .update({
      fonte: "trello",
      id_externo: novo.id,
      titulo: dados.titulo,
      prazo: dados.prazo,
      responsavel_id: membro.pessoa_id,
      categoria: `${nomeQuadro} › ${novo.lista}`.slice(0, 100),
      status_sync: "sincronizado",
      trello_cartao_id: null,
      ordem_tipo: "delegada",
      ordem_em: new Date().toISOString(),
    })
    .eq("id", id);
  if (error) return { erro: `Cartão criado no Trello, mas a tarefa não foi ligada a ele: ${mensagemDoBanco(error)}` };
  await supabase.from("tarefa_membros").upsert({ tarefa_id: id, membro_id: membro.id });
  if (r.tarefa.problema_id) await supabase.from("acoes_detalhes").upsert({ tarefa_id: id, quem: membro.nome });
  await acompanharProblema(supabase, r.tarefa.problema_id);

  revalidar(id);
  revalidatePath("/ordens");
  return { ok: true, mensagem: `Cartão criado para ${membro.nome}.`, url: novo.url };
}

/**
 * "Demandar" (RN-49x): de qualquer tela, o gestor cria a ordem e o cartão no quadro da equipe,
 * já com o responsável. É o mesmo Delegar, sem precisar de uma tarefa ou decisão antes.
 */
export async function demandar(_: EstadoFormulario, fd: FormData): Promise<EstadoFormulario & { url?: string; tarefaId?: string }> {
  const { supabase } = await exigirSessaoCompleta();
  const { dados, erros } = validar(delegarSchema, fd);
  const obra = validar(demandarObraSchema, fd);
  if (!dados || !obra.dados) return { erros: { ...erros, ...obra.erros } };
  if (!QUADROS_EQUIPE[dados.quadro]) return { erros: { quadro: "Escolha o quadro." } };
  const cred = await trelloGravavel(supabase);
  if ("erro" in cred) return { erro: cred.erro };

  const { data: tarefa, error } = await supabase
    .from("tarefas")
    .insert({ titulo: dados.titulo, descricao: dados.descricao, prazo: dados.prazo, obra_id: obra.dados.obra_id })
    .select("id")
    .single();
  if (error || !tarefa) return { erro: error ? mensagemDoBanco(error) : "Não foi possível criar a tarefa." };

  const resultado = await delegarNoTrello(supabase, tarefa.id, dados);
  if (!resultado.ok) {
    // Sem cartão, a demanda não existe: não deixa tarefa solta no sistema
    await supabase.from("tarefas").delete().eq("id", tarefa.id).eq("fonte", "manual");
    return resultado;
  }
  return { ...resultado, tarefaId: tarefa.id };
}

/** "Adiar": o prazo passa para a data escolhida, sempre depois de hoje. */
export async function adiarTarefa(id: string, _: EstadoFormulario, fd: FormData): Promise<EstadoFormulario> {
  if (!UUID.test(id)) return { erro: "Tarefa inválida." };
  const data = String(fd.get("adiar_ate") ?? "");
  if (!adiamentoValido(data, hojeSP())) return { erros: { adiar_ate: "Escolha uma data depois de hoje." } };
  const { supabase } = await exigirSessaoCompleta();
  const r = await tarefaAberta(supabase, id);
  if ("erro" in r) return { erro: r.erro };
  const { error } = await supabase.from("tarefas").update({ prazo: data }).eq("id", id);
  if (error) return { erro: mensagemDoBanco(error) };
  await acompanharProblema(supabase, r.tarefa.problema_id);
  revalidar(id);
  return { ok: true, mensagem: `Adiada para ${data.split("-").reverse().join("/")}.` };
}

/** "Não se aplica mais": a tarefa é encerrada como cancelada, com o motivo registrado na descrição. */
export async function naoSeAplicaTarefa(id: string, _: EstadoFormulario, fd: FormData): Promise<EstadoFormulario> {
  if (!UUID.test(id)) return { erro: "Tarefa inválida." };
  const { dados, erros } = validar(naoSeAplicaSchema, fd);
  if (!dados) return { erros };
  const { supabase } = await exigirSessaoCompleta();
  const r = await tarefaAberta(supabase, id);
  if ("erro" in r) return { erro: r.erro };
  const { error } = await supabase
    .from("tarefas")
    .update({ status: "cancelada", aguardando_pessoa_id: null, descricao: descricaoNaoSeAplica(r.tarefa.descricao, dados.motivo, hojeSP()) })
    .eq("id", id);
  if (error) return { erro: mensagemDoBanco(error) };
  await acompanharProblema(supabase, r.tarefa.problema_id);
  revalidar(id);
  redirect(`/tarefas/${id}`);
}

/**
 * "Delegar / repassar" em tarefa que veio do Trello (RN-49y): o mesmo cartão passa para a pessoa
 * escolhida (troca os membros), com novo prazo e a instrução como comentário. Vira ordem delegada.
 */
export async function repassarTarefaTrello(id: string, _: EstadoFormulario, fd: FormData): Promise<EstadoFormulario & { url?: string }> {
  if (!UUID.test(id)) return { erro: "Tarefa inválida." };
  const { dados, erros } = validar(repassarSchema, fd);
  if (!dados) return { erros };
  const { supabase } = await exigirSessaoCompleta();
  const { data: tarefa } = await supabase.from("tarefas").select("id, fonte, id_externo, status, prazo, problema_id").eq("id", id).maybeSingle();
  if (!tarefa) return { erro: "Tarefa não encontrada." };
  if (tarefa.fonte !== "trello" || !tarefa.id_externo) return { erro: "Esta tarefa não é um cartão do Trello." };
  if (tarefa.status === "concluida" || tarefa.status === "cancelada") return { erro: "Esta tarefa já foi encerrada." };
  const cred = await trelloGravavel(supabase);
  if ("erro" in cred) return { erro: cred.erro };
  const { data: membro } = await supabase.from("trello_membros").select("id, id_externo, nome, pessoa_id").eq("id", dados.membro).maybeSingle();
  if (!membro) return { erros: { membro: "Pessoa não encontrada no Trello." } };

  const { data: operacao } = await supabase
    .from("operacoes_externas")
    .insert({ ferramenta: "trello", operacao: "alterar", entidade: "tarefas", registro_id: id, id_externo: tarefa.id_externo })
    .select("id")
    .single();
  let url: string;
  try {
    ({ url } = await repassarCartaoTrello(cred, { idCartao: tarefa.id_externo, idMembro: membro.id_externo, prazo: dados.prazo, instrucao: dados.instrucao ?? undefined }));
  } catch (e) {
    const detalhe = e instanceof Error ? e.message : "Falha no Trello";
    if (operacao) await supabase.from("operacoes_externas").update({ status: "erro", erro: detalhe.slice(0, 500), executado_em: new Date().toISOString() }).eq("id", operacao.id);
    return { erro: "O Trello não aceitou o repasse. Confira se a pessoa é membro do quadro deste cartão." };
  }
  if (operacao) await supabase.from("operacoes_externas").update({ status: "sucesso", detalhe: url, executado_em: new Date().toISOString() }).eq("id", operacao.id);

  const { error } = await supabase
    .from("tarefas")
    .update({ responsavel_id: membro.pessoa_id, prazo: dados.prazo ?? tarefa.prazo, ordem_tipo: "delegada", ordem_em: new Date().toISOString() })
    .eq("id", id);
  if (error) return { erro: `Cartão repassado no Trello, mas a tarefa não foi atualizada: ${mensagemDoBanco(error)}` };
  await supabase.from("tarefa_membros").delete().eq("tarefa_id", id);
  await supabase.from("tarefa_membros").insert({ tarefa_id: id, membro_id: membro.id });
  await acompanharProblema(supabase, tarefa.problema_id);
  revalidar(id);
  revalidatePath("/ordens");
  return { ok: true, mensagem: `Cartão repassado para ${membro.nome}.`, url };
}
