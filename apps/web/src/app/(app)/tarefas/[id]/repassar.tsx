import { Cartao } from "@/components/ui";
import { exigirSessaoCompleta } from "@/lib/sessao";
import { FormularioRepassar } from "../../mesa/formularios";
import { repassarTarefaTrello } from "../acoes-comando";

/** Tarefa que veio do Trello e ainda está aberta: o gestor pode passá-la a alguém da equipe (RN-49y). */
export async function RepassarCartao({ tarefa }: { tarefa: { id: string; prazo: string | null } }) {
  const { supabase } = await exigirSessaoCompleta();
  const { data: membros } = await supabase.from("trello_membros").select("id, nome").order("nome");
  return (
    <Cartao titulo="Delegar / repassar">
      <p className="mb-3 text-xs text-suave">O mesmo cartão passa para a pessoa escolhida no Trello, com o novo prazo e a sua instrução. Entra no Controle de ordens.</p>
      <FormularioRepassar acao={repassarTarefaTrello.bind(null, tarefa.id)} membros={(membros ?? []).map((m) => ({ valor: m.id, rotulo: m.nome }))} prazoAtual={tarefa.prazo} />
    </Cartao>
  );
}
