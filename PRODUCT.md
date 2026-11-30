# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Três públicos, em ordem de prioridade para o design:

1. **Paciente da clínica (cliente final).** Mulher ou homem que achou a clínica no Google ou no Instagram, quase sempre pelo celular, muitas vezes à noite ou no fim de semana, fora do horário da recepção. Quer entender o que a clínica faz, confiar nela e marcar um horário sem precisar mandar mensagem e esperar resposta.
2. **Dona ou dono da clínica.** Negócio de 2 a 15 pessoas, sem site próprio ou com presença só no Google e no Instagram. Pouco tempo e pouca paciência para tecnologia. Avalia o produto vendo a demonstração com o nome da própria clínica.
3. **Victor (vendedor e implantador).** Gera uma demonstração por lead a partir de um JSON e a usa na conversa de venda.

## Product Purpose

Agenda Local vende um pacote implantado, não um software: site da clínica + agenda online + lembrete no WhatsApp + pedido de avaliação no Google + relatório mensal com o ganho em reais. Sucesso é a clínica perder menos horários, receber mais agendamentos fora do horário comercial e subir a nota no Google, e o dono ver isso em reais no relatório.

## Positioning

A diferença para Trinks, Booksy, Fresha e Google Agenda está na implantação feita por nós e no relatório que prova o valor. A demonstração chega pronta, com o nome, os serviços e a nota da clínica, antes de qualquer custo para o dono.

## Operating Context

- A venda começa por mensagem no WhatsApp e termina mostrando a demonstração no celular do dono.
- Cada clínica é um JSON em `src/clientes/<slug>.json`; a página dela fica em `/<slug>`. Um modelo serve a todas: outra clínica = outro JSON, sem código novo.
- Duas superfícies a construir: o **site da clínica** (para as pacientes, com a agenda embutida) e a **página de venda** do Agenda Local (para os donos, usando o site da clínica como prova).
- Hoje a confirmação do horário abre o WhatsApp da clínica com a mensagem pronta; não há gravação no banco.

## Capabilities and Constraints

- Pronto: página por cliente com escolha de serviço, dia e horário, confirmação pelo WhatsApp.
- Planejado (ordem do MVP em `docs/produto.md`): agendamentos reais no Supabase com horários ocupados, painel do dono, lembrete 24h antes, pedido de avaliação, relatório mensal.
- O JSON ainda não guarda dias de funcionamento (hoje todo dia aparece aberto, domingo incluído) e a agenda ainda mostra horários de hoje que já passaram. As duas coisas precisam ser corrigidas antes da demonstração.
- Para o lembrete e o pedido de avaliação funcionarem, o agendamento precisa pedir nome, WhatsApp e o aceite explícito (`aceita_whatsapp`, desmarcado por padrão).
- WhatsApp só pela Cloud API oficial, com template aprovado, e só para quem marcou `aceita_whatsapp`.
- Pedido de avaliação vai para todos os atendidos, sem filtro por satisfação e sem brinde.
- Fora do escopo: app próprio, pagamento online, multiunidade, automação não oficial de WhatsApp.
- Clínica de estética anuncia procedimentos sob regras de publicidade em saúde e estética: nada de "antes e depois" sensacionalista nem promessa de resultado.
- Repositório público: dados de clínicas reais ficam só em JSON ignorado pelo git; no repositório só existe o cliente fictício.

## Brand Commitments

- Textos em português do Brasil, tom direto e próximo, sem jargão de tecnologia.
- O site é da clínica, não do Agenda Local: a marca da clínica lidera; o Agenda Local aparece no máximo como assinatura discreta.
- Estilo visual: o padrão clássico de site de clínica, feito com capricho (decisão do Victor em 2026-11-30, depois de recusar uma direção conceitual). Régua de acabamento: sites de clínica como doctoragape.com.br.
- Cada clínica tem uma cor própria (`corPrimaria` no JSON); o modelo precisa funcionar com qualquer cor que o dono trouxer.

## Evidence on Hand

- Dados reais por clínica no JSON local: nome, endereço, WhatsApp, nota e número de avaliações no Google, expediente, serviços com duração.
- Não temos: fotos próprias das clínicas, depoimentos, preços confirmados, nomes de profissionais, logos. O modelo não pode inventar nenhum desses; onde faltar, usa material ilustrativo marcado como tal ou omite.
- A nota do Google só aparece com o número real de avaliações.

## Product Principles

1. Marcar um horário em menos de um minuto, pelo celular, sem falar com ninguém.
2. Mostrar a reputação real da clínica antes de pedir qualquer coisa.
3. Um modelo, muitas clínicas: tudo que muda de uma clínica para outra vive no JSON.
4. Nunca prometer resultado estético nem inventar prova.

## Accessibility & Inclusion

Mobile primeiro. Alvos de toque confortáveis, contraste WCAG AA com qualquer `corPrimaria` (o modelo precisa garantir texto legível sobre a cor do cliente), navegação por teclado e foco visível. Público adulto amplo, incluindo pacientes mais velhas: texto em tamanho confortável.
