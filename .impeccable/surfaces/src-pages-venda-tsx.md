---
version: 1
slug: "src-pages-venda-tsx"
primary_target: "src/pages/Venda.tsx"
related_targets: ["src/index.css"]
---

# Página de venda do Agenda Local

## Escopo e modo
Persuade. Rota `/`. Público: dona ou dono de clínica pequena em Joinville, sem tempo para tecnologia, que chegou pelo link enviado no WhatsApp.

## Direction contract
THESIS: Prova em vez de promessa: a demonstração funcionando dentro de um celular na primeira tela. Recusa a página de software com lista de recursos e tabela de preço.
OWN-WORLD: O mesmo sistema do site da clínica (neutros quentes, Manrope, linhas finas), com o verde-pinho #2d5a50 como cor do Agenda Local.
STORY: A dona entende que a paciente marca sozinha e o pedido chega no WhatsApp dela, testa a agenda no celular da página, vê o que já funciona e o que vem, e pede a demonstração com o nome da clínica.
FIRST VIEWPORT: Título grande à esquerda, subtítulo, botão "Quero ver com o nome da minha clínica"; à direita, celular com a demo /exemplo ao vivo. No celular, o aparelho vem logo abaixo do botão.
FORM: O padrão da categoria, executado com capricho (mesma escolha do site da clínica). seed: none (pinned) "Clínica clássica bem feita"
FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

## Regras
- Sem preço até a validação; "Quanto custa?" leva para a conversa.
- Lembrete, avaliação, relatório, perfil do Google, domínio próprio, link na bio e tabela de preços aparecem como "Também fazemos para você" (serviços que o Victor confirmou que entrega; prazo combinado na conversa). Só o que está no código aparece como "Já funciona".
- Número de WhatsApp em VITE_WHATSAPP_VENDA (.env.local).
