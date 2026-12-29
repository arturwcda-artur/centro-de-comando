# Manual de uso

Guia curto do Centro de Comando. Endereço: https://centro-de-comando-chi.vercel.app

## Menu

O menu tem 5 itens. Os subitens aparecem quando o item está aberto.

| Item | O que tem dentro |
|---|---|
| **Mesa** | Controle de ordens, Meu dia, Tarefas, Problemas |
| **Obras** | Painel executivo, Alertas, Planejamento, Contratos e financeiro, Documentos, Relatórios |
| **Agenda** | Compromissos dos próximos 14 dias |
| **Equipe** | Placar da equipe |
| **Configurações** | Gatilhos, Integrações, Cadastros |

No alto de todas as telas ficam a busca e o botão **Demandar** (no celular, só o ícone de enviar).

## Rotina

| Quando | O que fazer | Onde |
|---|---|---|
| Todo dia | Decidir, aprovar e cobrar o que precisa de você | **Mesa** (tela inicial) |
| Todo dia | Ver prioridades e compromissos | **Mesa > Meu dia** |
| Todo dia | Ver se o que você mandou fazer foi feito | **Mesa > Controle de ordens** |
| Todo dia | Ver o que pede atenção | **Obras > Alertas** |
| Toda semana | Ver o que falta em cada obra | **Obras**, na Sala de Situação |
| Toda semana | Ver quanto a equipe resolveu | **Equipe** |
| Toda semana | Conferir se as integrações estão em dia | **Configurações > Integrações** |
| Ao fechar medição | Salvar a planilha e conferir em **Obras > Contratos e financeiro** | Pasta da obra |
| A cada 3 meses | Rodar o teste de restauração | Ver abaixo |

## Mesa do Gestor

Tela inicial. Mostra só o que precisa da direção do gestor operacional no Grupo C.Salles, com filtro por empresa, obra e área.

| Caixa | O que aparece |
|---|---|
| 🔴 Decidir | Decisões pendentes lançadas pelo assistente, com recomendação, motivo, impacto e prazo |
| 🟠 Aprovar | Aprovações lançadas pelo assistente, medições elaboradas/enviadas, aditivos em análise e ordens concluídas que você ainda não conferiu |
| 🟡 Cobrar | Ordens que você delegou, vencidas há 3 dias ou mais, ou paradas há 7 dias ou mais. Os limites mudam em **Gatilhos** |
| ⚠️ Alertas | Marcos e recebimentos dos próximos 15 dias, contratos, problemas críticos sem plano, integrações com falha e pendências da ficha da PRF-RECANTO; marcos vencidos aparecem numa linha só |

Clique numa decisão para escolher:

- **Decidido**: registra o que foi decidido, quem decidiu e quando. Marque se afeta cronograma ou orçamento e se deve gerar uma ação.
- **Delegar para a equipe**: cria a tarefa e o cartão no quadro da equipe no Trello.
- **Adiar**: o item volta na data escolhida.
- **Não se aplica mais**: tira o item da Mesa. O motivo é obrigatório.

## Mandar fazer e cobrar

| Situação | O que usar |
|---|---|
| Pedir algo novo, de qualquer tela | **Demandar**, no alto da tela. Escolha quadro, lista, pessoa, prazo e prioridade. A obra é opcional |
| Tarefa criada no sistema | Abra a tarefa e escolha **Fazer eu** (reserva horário na sua Agenda), **Delegar para a equipe**, **Adiar** ou **Não se aplica mais** |
| Cartão que já está no Trello | Abra a tarefa e use **Delegar / repassar**. O mesmo cartão passa para a pessoa escolhida, com novo prazo e sua instrução |
| Ação de um problema | Na tela do problema, clique em **Fazer eu · Delegar · Adiar · Não se aplica** |

Tudo o que você delega ou assume vira uma ordem em **Mesa > Controle de ordens**, com quem está, prazo e situação. Quando a ordem for concluída, veja o resultado e clique em **Conferido**.

Ao concluir uma tarefa criada no sistema, você pode registrar a saída ou decisão. Se marcar **Afeta o planejamento da obra**, o sistema cria a tarefa de atualizar o cronograma, e você avalia o efeito em **Obras > Planejamento > Decisões no planejamento**.

A tela **Tarefas** mostra do quadro da equipe só os seus cartões e as suas ordens. Para ver os demais, clique em **Mostrar também**. Em **Enviar por WhatsApp**, cada botão abre a mensagem pronta para um responsável; você confere e envia.

## Obras

A **Sala de Situação**, no topo da tela Obras, mostra uma linha por obra e uma etiqueta por área: Contrato, Prazo, Medição, Documentação e Problemas. A data é a da informação mais recente.

| Etiqueta | O que significa |
|---|---|
| **Falta** | Falta algo ou há um problema grave. A obra sobe para o topo |
| **Desatualizado** | Existe, mas passou do limite sem atualização |
| **Atenção** | Precisa ser conferido |
| **Em dia** | Nada pendente |

Clique na obra para abrir a ficha. O quadro **Prontidão da obra** diz o que falta em cada item. **Conferir** quer dizer que o item precisa da sua conferência; se for documento, ele não foi encontrado nas pastas, e pode existir em outro lugar. As abas da ficha abrem planejamento, contrato e medições, tarefas, problemas, documentos e relatório da obra.

## Gatilhos

Em **Configurações > Gatilhos** você escolhe o que toca o alarme e o limite de cada um, por exemplo quantos dias uma ordem pode atrasar. Desligado, o item continua na ficha da obra como item a conferir, mas não vai para a Mesa. Clique em **Gravar gatilhos** para valer.

## Agenda

Em **Novo compromisso**, escolha a data e a duração e clique em **Buscar horário disponível**. O sistema mostra até 3 horários livres, de segunda a sexta, das 08:00 às 16:00, sem o almoço. Clique em um para preencher o formulário e depois salve.

## Equipe

A semana vai de segunda a domingo, e o mês é o do calendário. O período em andamento aparece como **Parcial**. Um dia depois de terminar, ele vira **Placar oficial** e não muda mais, mesmo que alguém mexa no Trello. **PDF deste placar** gera o relatório.

## O que acontece sozinho

| Rotina | Quando | Precisa do computador ligado? |
|---|---|---|
| Sincronização de Trello, Agenda e Drive | Várias vezes por dia. É programada de hora em hora, mas pode levar algumas horas | Não |
| Conferência do sistema publicado | Uma vez por dia, em horário variável | Não |
| Backup do banco | Segunda, 08:00 | Sim. Se estiver desligado, roda ao ligar |
| Leitura de cronogramas, medições e pastas | Segunda, 08:30 | Sim. Se estiver desligado, roda ao ligar |

## Onde cada dado é mantido

| Dado | Onde alterar |
|---|---|
| Cartões da equipe | Trello. Pelo sistema, dá para criar, repassar e concluir |
| Compromissos | Google Agenda ou tela **Agenda** |
| Suas tarefas | Tela **Tarefas** ou **Meu dia** |
| Cronograma | MS Project |
| Medição | Planilha Excel da obra |
| Problemas e planos 5W2H | Tela **Problemas** |
| Obras, contratos, aditivos e decisões | Centro de Comando |

Depois de mudar um dado fora do sistema, espere a próxima sincronização. Em **Configurações > Integrações**, **Sincronizar agora** antecipa a leitura do Trello, da Agenda e do Drive.

## Assistente no Claude

1. Abra uma conversa no Claude.
2. No botão **+**, em **Conectores**, deixe `Centro de Comando` ligado.
3. Pergunte em linguagem normal, por exemplo: "O que está vencido na PRF?"

O assistente só lê. Ele não vê agenda, cronograma detalhado, documentos, números da Equipe nem conteúdo com credencial. Para cortar o acesso, use **Revogar** em **Configurações > Integrações**.

## Teste de restauração

Com o computador ligado, abra o atalho `agente-local\testar-restauracao.cmd`. O resultado certo termina com `Diferentes: 0. Ausentes: 0.`

## Quando algo parar

Veja o [Plano de recuperação](RECUPERACAO.md).
