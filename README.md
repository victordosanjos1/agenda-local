# Agenda Local

Site com agenda online para negócios que atendem com horário marcado: clínicas de estética, barbearias, salões, odontologia, manicure, fisioterapia. O cliente escolhe serviço, dia e horário pelo celular, a qualquer hora, e o pedido chega pronto no WhatsApp do negócio.

**No ar: [agendalocaljoinville.vercel.app](https://agendalocaljoinville.vercel.app)**

Não é um aplicativo para o dono configurar: é um pacote implantado. Cada negócio recebe o próprio site, montado a partir de um arquivo JSON, sem código novo.

![Página de venda do Agenda Local, com a demonstração funcionando dentro de um celular](docs/prints/pagina-de-venda.png)

## O que já funciona

- **Site do negócio com agenda na primeira tela**: serviços, dias de funcionamento e horários livres. Horários de hoje que já passaram e dias fechados não aparecem.
- **Pedido pelo WhatsApp**: a pessoa informa nome e telefone, marca (ou não) o aceite para lembrete e avaliação, e o WhatsApp do negócio abre com a mensagem pronta.
- **Reputação à vista**: nota e número de avaliações do Google, e "aberto agora" calculado pela hora local.
- **Uma cor por negócio**: o texto sobre a cor do cliente fica claro ou escuro automaticamente, para continuar legível com qualquer cor.
- **Página de venda** na rota `/`, com uma demonstração que o visitante testa ali mesmo.

<img src="docs/prints/site-exemplo-celular.png" alt="Site de uma clínica fictícia no celular, com a agenda logo abaixo da foto" width="300">

## Próximos passos

1. Agendamentos gravados no Supabase e horários ocupados escondidos (esquema em [supabase/schema.sql](supabase/schema.sql)).
2. Painel do dono: agenda do dia, cancelar, marcar falta.
3. Lembrete 24h antes pela API oficial do WhatsApp, só para quem aceitou.
4. Pedido de avaliação no Google depois do atendimento, para todos os atendidos.
5. Relatório mensal com agendamentos, faltas e avaliações.

Detalhes em [docs/produto.md](docs/produto.md).

## Stack

Vite, React 19, TypeScript, React Router. Testes com Vitest. Supabase para os dados (próxima etapa).

## Rodar

```bash
npm install
npm run dev      # abre em http://localhost:5173
npm test         # testes (Vitest)
npm run build    # checa tipos e gera dist/
```

- Página de venda: `http://localhost:5173/`
- Site de exemplo: `http://localhost:5173/exemplo`

Para o botão da página de venda abrir o seu WhatsApp, crie `.env.local` com `VITE_WHATSAPP_VENDA=55DDDNUMERO` (veja [.env.example](.env.example)).

## Criar o site de um negócio

1. Copie `src/clientes/exemplo.json` para `src/clientes/<slug>.json`. Esse arquivo fica só na sua máquina: o `.gitignore` impede que dados de clientes reais vão para o repositório público.
2. Preencha nome, categoria, chamada, endereço, cidade, WhatsApp (só dígitos, com 55 e DDD), nota do Google, expediente, dias de funcionamento (`diasSemana`, 0 = domingo), serviços com duração e descrição, cor e fotos.
3. Abra `http://localhost:5173/<slug>`.

Fotos ilustrativas do Pexels; origem em [public/fotos/ORIGEM.txt](public/fotos/ORIGEM.txt). No site final entram as fotos do próprio negócio.

## Design

O produto e o sistema visual estão documentados em [PRODUCT.md](PRODUCT.md) e [DESIGN.md](DESIGN.md).
