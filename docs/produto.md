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
2. **Agendamentos reais, com serviços de duração e preço e agenda por profissional**: gravar no Supabase (`agendamentos`), esconder horários ocupados, o cliente escolhe serviço, profissional e horário (ou "sem preferência"), e a duração de cada serviço define o espaço que ele ocupa. Folga, almoço e feriado entram como bloqueios. (Código e testes prontos; falta criar o projeto Supabase: ver `docs/supabase.md`.)
3. **Painel do dono**: lista do dia, cancelar, marcar falta.
4. **Lembrete**: mensagem no WhatsApp 24h antes, via WhatsApp Cloud API com template aprovado e opt-in do cliente final.
5. **Pedido de avaliação**: link do Google enviado após o atendimento.
6. **Relatório mensal**: agendamentos, faltas evitadas, avaliações novas, receita estimada e, com a IA, conversas atendidas fora do horário e horários marcados por ela.
7. **Assistente de WhatsApp com IA (diferencial)**: responde o cliente só com o que o negócio cadastrou, confere a agenda real, marca horário depois de gravar no banco, passa para o dono quando precisa e manda o resumo da manhã. Só pela API oficial; depende dos itens 2 e 4. Especificação e etapas em `docs/assistente-ia.md`. Não divulgar como pronto antes de funcionar.

## Adaptação por tipo de negócio
O aplicativo é um só; cada cliente recebe o que o negócio dele precisa, pelo JSON em `src/clientes/` (sem código por cliente).
- **Barbearia, salão, manicure, estúdio:** serviços, profissional, horário. Nada de ficha.
- **Clínicas e consultórios (odontologia, fisioterapia, estética com procedimento):** ficha de saúde antes da primeira
  consulta. Cada especialidade pergunta coisas diferentes, então a ficha é montada com a clínica.
- **Ainda não existe.** A página de venda já diz que é feito sob medida. Antes de construir, desenhar à parte, porque
  dado de saúde é dado pessoal sensível na LGPD (art. 11) e muda a responsabilidade do projeto:
  - só os campos que a clínica definir, nada de coleta "por garantia";
  - aviso claro e consentimento específico do paciente, registrado com data;
  - visível só para o dono da clínica (RLS própria, tabela separada de `agendamentos`), nunca em mensagem de WhatsApp, e fora do que a IA lê;
  - o paciente pode pedir para apagar; prazo de guarda combinado com a clínica;
  - a clínica é a responsável pela decisão do que coletar; o contrato precisa dizer isso e quem opera os dados (revisar com advogado, junto com o contrato já pendente);
  - Supabase com a região certa e acesso restrito; sem dados de paciente no repositório nem no `.env`.
- **Demonstração pronta:** `/exemplo-odontologico` (clínica fictícia, JSON versionado em `src/clientes/exemplo-odontologico.json`): equipe com horários diferentes, serviços com duração e ficha de saúde. A ficha só aparece com `agendaOnline` desligado e **não envia nem guarda nada**: as respostas ficam na tela e não vão para o WhatsApp. Perguntas e consentimento vêm do JSON (`fichaSaude`), validados por `src/lib/ficha.ts`.
- Para um lead real, copiar o JSON para a pasta de demos privadas e trocar nome, equipe, serviços e perguntas pelas da clínica.
- A IA do WhatsApp trata qualquer pergunta clínica como "passar para o humano" (item 1 de `docs/assistente-ia.md`).

## Ideias já pensadas, em ordem sugerida
Tudo isto vem depois do painel do dono (item 3), menos o que está marcado como "sem código".
1. **Perfil do Google em dia com o link de agendar** e o mesmo link na bio do Instagram. Sem código. Resolve de cara o caso da Barbearia do Ângelo (quem só tem WhatsApp e Instagram) e entra na visita.
2. **QR Code no balcão** para agendar e para avaliar. Sem código: o QR aponta para `/<slug>` e para o link de avaliação do Google. Vale para todos os clientes.
3. **Bloqueio de horários** (folga, almoço, feriado): a tabela e a regra já existem no banco; falta a tela no painel do dono.
4. **Ficha do cliente com histórico**: sai dos próprios agendamentos, ligados pelo telefone. Precisa do painel e de cuidado com LGPD (guardar só o necessário, o dono pode apagar).
5. **Feed iCal para o Google Agenda**: endereço secreto por negócio (e por profissional) que o Google Agenda assina. Só leitura. Quem tem o endereço vê os horários, então o endereço precisa ser longo, aleatório e trocável.
6. **Vitrine de serviços com antes e depois**: seção na página do negócio. Precisa de foto do cliente final com autorização por escrito; em saúde e estética, conferir as regras de publicidade do conselho de cada profissão antes de usar antes e depois.
7. **Indique um amigo**: código por cliente e contagem de quem veio. O benefício não pode estar ligado a avaliação no Google (regra do Google).

## Fora do escopo agora
- App próprio para o cliente final: a página web basta.
- Pagamento online: aumenta custo e atrito na venda.
- Multiunidade e redes: o foco é o negócio de 2 a 15 pessoas.
- Cardápio em realidade aumentada: caro e sem retorno medível.
- Envio automático por WhatsApp não oficial: risco de banimento do número.

## Leads
A lista de prospecção fica fora deste repositório, em `Documentos/Prospeccao-Joinville/leads-joinville.csv`.
