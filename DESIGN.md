---
name: Agenda Local · Site de clínica
description: Site clássico de clínica com a agenda na primeira tela. Um modelo, muitas clínicas; a cor vem do JSON.
colors:
  marca: "var(--marca)"
  marca-texto: "var(--marca-texto)"
  fundo: "#f8f5f2"
  superficie: "#ffffff"
  tinta: "#1c1714"
  suave: "#5c524c"
  linha: "#e6dfd9"
  erro: "#a3261b"
  ok: "#1f7a4d"
  estrela: "#e3a514"
  fundo-noite: "#141110"
  superficie-noite: "#1e1a18"
  tinta-noite: "#f2ede9"
  suave-noite: "#b4aaa3"
  linha-noite: "#362f2b"
typography:
  titulo:
    fontFamily: "Manrope, system-ui, sans-serif"
    fontSize: "clamp(2rem, 7.5vw, 3.75rem)"
    fontWeight: 800
    lineHeight: 1.05
    letterSpacing: "-0.03em"
  secao:
    fontFamily: "Manrope, system-ui, sans-serif"
    fontSize: "clamp(1.625rem, 4.5vw, 2.25rem)"
    fontWeight: 800
    lineHeight: 1.15
    letterSpacing: "-0.025em"
  item:
    fontFamily: "Manrope, system-ui, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 700
    lineHeight: 1.3
  corpo:
    fontFamily: "Manrope, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 500
    lineHeight: 1.55
  rotulo:
    fontFamily: "Manrope, system-ui, sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 700
    lineHeight: 1.3
rounded:
  sm: "10px"
  md: "16px"
  lg: "24px"
  pilula: "999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "40px"
  xxl: "64px"
components:
  botao-principal:
    backgroundColor: "{colors.marca}"
    textColor: "{colors.marca-texto}"
    typography: "{typography.item}"
    rounded: "14px"
    padding: "12px 20px"
    height: "54px"
  botao-secundario:
    backgroundColor: "{colors.superficie}"
    textColor: "{colors.tinta}"
    rounded: "{rounded.pilula}"
    height: "48px"
  opcao:
    backgroundColor: "{colors.superficie}"
    textColor: "{colors.tinta}"
    rounded: "12px"
    height: "46px"
  opcao-escolhida:
    backgroundColor: "{colors.marca}"
    textColor: "{colors.marca-texto}"
  cartao-agenda:
    backgroundColor: "{colors.superficie}"
    rounded: "20px"
    padding: "28px"
  campo:
    backgroundColor: "{colors.fundo}"
    textColor: "{colors.tinta}"
    rounded: "{rounded.sm}"
    height: "48px"
---

# Design System: Agenda Local · Site de clínica

## Overview

Site de clínica no padrão que a paciente já conhece, feito com capricho. A régua de acabamento é a de bons sites de clínica de Joinville: foto grande em moldura arredondada, título forte sobre a foto, ação de agendar visível. A diferença é a agenda: os horários livres aparecem já na primeira tela, num cartão sobre a foto, em vez de só um botão "Agendar no WhatsApp".

Um modelo serve todas as clínicas. O que muda vem do JSON: nome, chamada, fotos, tratamentos, nota do Google, horários, dias e `corPrimaria`.

Tema claro e escuro seguem a preferência do aparelho: a paciente costuma agendar à noite, pelo celular.

## Colors

Estratégia **Restrained**: neutros quentes e uma cor de marca, a da clínica.

### Primary
- **Marca** `var(--marca)`: vem de `corPrimaria`. Botões principais, opção escolhida (dia, horário), ícones de apoio. É a única cor forte da página.
- **Texto sobre a marca** `var(--marca-texto)`: calculado por `corDeTexto()` em `src/lib/agenda.ts`, branco ou quase-preto, o que der mais contraste. Qualquer cor de clínica passa AA.

### Neutral
- **Fundo** `#f8f5f2`, **superfície** `#ffffff`, **tinta** `#1c1714`, **suave** `#5c524c` (7:1 sobre o fundo), **linha** `#e6dfd9`.
- Noite: fundo `#141110`, superfície `#1e1a18`, tinta `#f2ede9`, suave `#b4aaa3`, linha `#362f2b`.

### Named Rules
- **Uma cor forte só.** A cor da clínica marca ação e escolha; nada mais compete com ela.
- **Estrela é dourada** `#e3a514` (e `#ffcf5c` sobre a foto), só na nota do Google.
- **Status aberto** tem um ponto verde; fechado, cinza. O texto diz o estado, a cor só reforça.

## Typography

Uma família, **Manrope** (variável, 400–800), servida pelo próprio site em `public/fonts/`.

### Hierarchy
- **Título** (800, até 3,75rem, -0,03em): a chamada sobre a foto, no máximo 14 caracteres por linha.
- **Seção** (800, até 2,25rem): Tratamentos, nome da clínica, Onde estamos.
- **Item** (700, 1,125rem): nome do tratamento, botões.
- **Corpo** (500, 1rem, entrelinha 1,55, até 60ch).
- **Rótulo** (700, 0,8125rem, cor suave): Tratamento, Dia, Horário, Endereço.

### Named Rules
- **Horários em algarismos tabulares.**
- **Sem rótulo acima do título.** A categoria e a cidade ficam numa linha discreta, não numa etiqueta.

## Layout

- **Celular**: topo fixo (nome e WhatsApp), foto de 340px com título e selos sobre ela, cartão de agenda sobreposto à base da foto (-40px), depois Tratamentos, A clínica, Onde estamos. Margem lateral de 16px.
- **Tablet (720px+)**: navegação aparece no topo; A clínica em duas colunas (foto e texto).
- **Desktop (1040px+)**: foto ocupa a largura toda (até 680px de altura); título à esquerda sobre véu escuro; cartão de agenda de 420px à direita, dentro da foto. Tratamentos em duas colunas. Largura máxima de 1200px.
- Seções separadas por 64px; mais espaço acima do título do que abaixo.

## Elevation & Depth

- Só o cartão de agenda flutua: sombra suave com deslocamento (`0 12px 32px -12px`).
- O resto é plano, separado por linhas finas de 1px.
- Véu escuro sobre a foto para o texto ler sobre qualquer imagem.

## Shapes

- Foto e cartão: 24px e 20px.
- Botão principal: 14px. Opções de dia e horário: 12px. Campos: 10px.
- Botões secundários e selos: pílula.

## Components

### Cartão de agenda
Tratamento (lista suspensa nativa), Dia (faixa rolável com os próximos 7 dias de funcionamento: Hoje, Amanhã, Qua 02/12), Horário (grade). Horários de hoje que já passaram não aparecem; sem horário livre, mostra o aviso e o botão para o próximo dia. Ao escolher um horário, a ficha abre com uma transição curta: nome, WhatsApp com máscara, aceite desmarcado por padrão e botão Confirmar com o resumo ("Confirmar limpeza de pele · hoje, 15:00"). Erros aparecem abaixo do campo, em texto. Ao confirmar, abre o WhatsApp da clínica com a mensagem pronta e o cartão mostra "Pedido enviado".

### Tratamentos
Lista com linhas finas, nunca cartões iguais: nome, descrição de uma frase, duração com ícone de relógio e botão "Agendar", que escolhe o tratamento e leva ao cartão.

### Selos sobre a foto
Nota do Google ("4,8 · 211 avaliações no Google") e status ("Aberto agora · até 18h"). A nota só aparece com o número real de avaliações.

### Imagem ilustrativa
Toda foto que não é da clínica leva o selo "Imagem ilustrativa" (`fotos.ilustrativas: true` no JSON). Origem das fotos padrão em `public/fotos/ORIGEM.txt`.

### Ícones
SVG próprio, traço de 1,8–2px ou preenchido, 16–22px: estrela, WhatsApp, mapa, relógio, seta, confirmação. Sem emoji.

### Página de venda (`/`)
Mesmo sistema, com a cor do Agenda Local, verde-pinho `#2d5a50`, no lugar da cor da clínica. Componentes próprios:
- **Celular com a demo ao vivo**: moldura escura de 300×620px, raio 44px, com `/exemplo` num iframe escalado de 390px para 280px. A dona testa a agenda dentro da página.
- **Lista "Já funciona" / "Chegando"**: duas colunas de itens com linhas finas; os itens prontos têm o círculo cheio na cor da marca, e os que ainda vão chegar, só o contorno.
- **Passos numerados** em círculo de contorno (a ordem importa: demonstração, ajuste, no ar).
- **Perguntas** com `<details>` nativo e seta que gira.
- **Bloco final** na cor da marca, com o botão invertido (fundo claro, texto na cor da marca).

## Do's and Don'ts

### Do:
- Manter a agenda na primeira tela em todos os tamanhos.
- Trocar as fotos ilustrativas pelas fotos reais da clínica assim que houver.
- Testar cada clínica nova com a própria `corPrimaria` no claro e no escuro.

### Don't:
- Não usar foto de procedimento invasivo (agulha, seringa) nem antes e depois.
- Não inventar depoimento, preço, profissional ou certificação.
- Não usar cartões iguais de ícone + título + texto como estrutura da página.
- Não usar uma segunda cor forte além da cor da clínica.
