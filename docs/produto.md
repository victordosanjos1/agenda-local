# Agenda Local: produto

## Problema
Como fazer pequenos comércios de Joinville (barbearias, salões, estética, odontologia) receberem mais clientes e perderem menos horários, sem o dono precisar entender de tecnologia?

## Direção
Vender um pacote implantado, não um software: página + agenda online + lembrete no WhatsApp + pedido de avaliação no Google + relatório mensal com o ganho em reais. O diferencial é a implantação feita por nós e o relatório que prova o valor.

## Preço (estimativa a validar)
- Implantação: R$ 490 a R$ 990.
- Mensalidade: R$ 99 a R$ 199.
- Âncora de venda: 3 horários recuperados por mês a R$ 60 já pagam a mensalidade.

## Premissas a validar
- [ ] Donos pagam mensalidade. Teste: 10 conversas, 3 pedidos de preço.
- [ ] A diferença para Trinks, Booksy e Google Agenda está na implantação e no atendimento.
- [ ] Pedido de avaliação por link após o atendimento respeita as regras do Google (pedir a todos, sem incentivo).

## MVP, em ordem
1. **Demonstração por lead** (feito): página `/<slug>` gerada de um JSON.
2. **Agendamentos reais**: gravar no Supabase (`agendamentos`) e esconder horários ocupados. (Código e testes prontos; falta criar o projeto Supabase: ver `docs/supabase.md`.)
3. **Painel do dono**: lista do dia, cancelar, marcar falta.
4. **Lembrete**: mensagem no WhatsApp 24h antes, via WhatsApp Cloud API com template aprovado e opt-in do cliente final.
5. **Pedido de avaliação**: link do Google enviado após o atendimento.
6. **Relatório mensal**: agendamentos, faltas evitadas, avaliações novas, receita estimada e, com a IA, conversas atendidas fora do horário e horários marcados por ela.
7. **Assistente de WhatsApp com IA (diferencial)**: responde o cliente só com o que o negócio cadastrou, confere a agenda real, marca horário depois de gravar no banco, passa para o dono quando precisa e manda o resumo da manhã. Só pela API oficial; depende dos itens 2 e 4. Especificação e etapas em `docs/assistente-ia.md`. Não divulgar como pronto antes de funcionar.

## Fora do escopo agora
- App próprio para o cliente final: a página web basta.
- Pagamento online: aumenta custo e atrito na venda.
- Multiunidade e redes: o foco é o negócio de 2 a 15 pessoas.
- Cardápio em realidade aumentada: caro e sem retorno medível.
- Envio automático por WhatsApp não oficial: risco de banimento do número.

## Leads
A lista de prospecção fica fora deste repositório, em `Documentos/Prospeccao-Joinville/leads-joinville.csv`.
