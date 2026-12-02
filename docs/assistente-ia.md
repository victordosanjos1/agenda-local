# Assistente de WhatsApp com IA

Diferencial do Agenda Local. **Ainda não existe**: a página de venda mostra como "em montagem com os primeiros clientes".
Não divulgar como pronto até rodar para um cliente de verdade. Depende da agenda real (`docs/supabase.md`).

## Essenciais (sem isso o dono perde a confiança)
1. **Passar para o humano.** A IA para e avisa o dono no privado quando o cliente reclama, pede desconto, faz pergunta
   médica ou fica irritado. Se o dono responde pelo celular, a IA pausa naquele chat.
2. **Responder só com o que está cadastrado.** Serviços, preço, duração, endereço, regras (sinal, tolerância de atraso)
   e FAQ de cada negócio. Fora disso: "vou confirmar com o dono". A duração por serviço define os horários livres.
3. **Só confirmar horário depois de gravar no banco.** Usa a função `agendar` do Supabase, nunca confirma "de cabeça".
   Aproveita a trava de horário duplo (`sem_sobreposicao`).
4. **Aviso de assistente virtual** na primeira mensagem e consentimento do cliente (LGPD e regra da Meta).
5. **Botão "pausar IA"** no painel do dono.

## Fazem a IA parecer indispensável
6. Cancelar e remarcar pela conversa; o horário liberado volta para a agenda.
7. Lista de espera: quando alguém cancela, a IA oferece o horário ao próximo da fila.
8. Lembrete 24h antes com resposta rápida ("1 confirma, 2 remarca").
9. Áudio: transcrever o áudio do cliente e responder.
10. Resumo da manhã: agenda do dia, horários vagos hoje, faltas de ontem, clientes novos e o que a IA marcou de madrugada.

## Prova de valor
11. Relatório mensal ligado à IA: conversas atendidas fora do horário, horários marcados por ela, receita estimada.
12. O dono vê as conversas que a IA teve.

## O que isso pede no banco (ainda não existe no `schema.sql`)
- `conversas` (negocio, telefone do cliente, estado: ia / pausada / aguardando dono, consentimento e data) e `mensagens`
  (direção, texto, origem: cliente / ia / dono, horário). Dá o item 12 e a pausa por chat (item 1).
- `faq` e `regras` por negócio (ou campos no cliente): base única de onde a IA tira as respostas (item 2).
- `lista_espera` (negocio, servico, dia, telefone, ordem) (item 7).
- Ligar `agendamentos` à conversa que o criou (`origem = 'ia'`), para o relatório (item 11).
- Chave `pausar_ia` no negócio (item 5). Toda tabela com RLS, como as de hoje.

## O que a IA usa da agenda (já pronto no banco)
- Duração por serviço (`servicos.duracao_min`): define quanto espaço o atendimento ocupa.
- Profissional: `equipe_do_negocio` diz quem faz o quê; `agendar` aceita o profissional ou "sem preferência".
- Horários livres: `ocupacao_do_dia` (atendimentos e bloqueios por profissional) + a mesma regra de `horariosLivres`
  do site. A IA só confirma depois que `agendar` responde sem erro, e usa o nome de quem a função devolve.

## Regras do WhatsApp para conferir na Meta antes de vender
- Só pela API oficial (Cloud API). Um número por negócio; confirmar se a "coexistência" com o WhatsApp do celular vale no Brasil.
- Resposta livre só dentro de 24 h depois da mensagem do cliente. Fora disso (lembrete 24h, resumo da manhã), mensagem modelo aprovada, com custo.
- Conferir a política da Meta sobre chatbots com IA na plataforma: o permitido é assistente de atendimento do próprio negócio, não IA genérica.
- Resposta rápida "1 / 2" e botões dependem do tipo de modelo aprovado.

## Etapas
1. Agenda real no Supabase (feito e testado, desligado).
2. Receber mensagens e responder dúvidas e horários livres, com 1, 2 e 4.
3. IA marcando, cancelando e remarcando (3, 6).
4. Passar para o humano e pausar (1, 5), antes de qualquer cliente real.
5. Resumo da manhã e lembrete com resposta rápida (8, 10).
6. Piloto com um cliente (ex.: Jana Fantoni); depois áudio, lista de espera, relatório e conversas (7, 9, 11, 12).
