import { useEffect, type CSSProperties } from 'react'

// Número do vendedor fica fora do git: defina VITE_WHATSAPP_VENDA no .env.local (só dígitos, com 55 e DDD).
const whatsappVenda = import.meta.env.VITE_WHATSAPP_VENDA || '5547900000000'

const msgDemo = 'Oi! Vi o Agenda Local e quero ver a demonstração com o nome do meu negócio.'
const linkDemo = `https://wa.me/${whatsappVenda}?text=${encodeURIComponent(msgDemo)}`

function Seta() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  )
}

function Check() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  )
}

const hoje = [
  { titulo: 'Site do seu negócio com agenda', texto: 'Nome, serviços, fotos, nota do Google e endereço numa página só, pronta para o link do Instagram e do Google.' },
  { titulo: 'Horários livres na primeira tela', texto: 'O cliente escolhe serviço, dia e horário pelo celular, a qualquer hora, sem esperar resposta.' },
  { titulo: 'Pedido chega no seu WhatsApp', texto: 'Com nome, telefone, serviço e horário já escritos. Você ou a recepção só confirmam.' },
]

const emBreve = [
  { titulo: 'Lembrete na véspera', texto: 'Mensagem automática pelo WhatsApp oficial para quem aceitou receber, para reduzir faltas.' },
  { titulo: 'Pedido de avaliação no Google', texto: 'Depois do atendimento, um convite para avaliar, enviado a todos os clientes atendidos.' },
  { titulo: 'Relatório do mês', texto: 'Agendamentos, faltas e avaliações novas, com a estimativa em reais.' },
]

const passos = [
  { titulo: 'Você vê o seu negócio funcionando', texto: 'Montamos uma demonstração com o nome, os serviços e a nota do seu negócio, sem custo.' },
  { titulo: 'A gente ajusta com você', texto: 'Serviços, durações, dias, horários, fotos e cor. Você não precisa mexer em nada.' },
  { titulo: 'O link vai para o ar', texto: 'Colocamos no perfil do Google e na bio do Instagram. A partir daí, a agenda fica aberta o dia todo.' },
]

const perguntas = [
  { p: 'Preciso entender de tecnologia?', r: 'Não. A implantação é feita por nós: você manda as informações e recebe o site funcionando.' },
  { p: 'Funciona com o WhatsApp que eu já uso?', r: 'Sim. O pedido de agendamento chega no número de WhatsApp que você já atende hoje.' },
  { p: 'Meu cliente precisa baixar algum aplicativo?', r: 'Não. É uma página que abre no navegador do celular.' },
  { p: 'Serve para o meu tipo de negócio?', r: 'Serve para quem atende com horário marcado: clínica de estética, barbearia, salão, odontologia, manicure, fisioterapia, estúdio de tatuagem. Cada negócio recebe o próprio site, com os próprios serviços.' },
  { p: 'Posso usar as minhas fotos?', r: 'Deve. A demonstração usa imagens ilustrativas; no site final entram as fotos do seu espaço.' },
  { p: 'Quanto custa?', r: 'Depende do tamanho do negócio e do que você precisa. Conversamos pelo WhatsApp depois que você vir a demonstração.' },
]

export default function Venda() {
  useEffect(() => { document.title = 'Agenda Local · Agenda online para negócios de Joinville' }, [])

  return (
    <div className="site venda" style={{ '--marca': '#2d5a50', '--marca-texto': '#ffffff' } as CSSProperties}>
      <header className="topo">
        <a className="marca" href="#inicio">Agenda Local</a>
        <nav aria-label="Seções">
          <a href="#incluido">O que inclui</a>
          <a href="#como">Como funciona</a>
          <a href="#perguntas">Perguntas</a>
        </nav>
        <a className="botao-whats" href={linkDemo} target="_blank" rel="noreferrer">Pedir demonstração</a>
      </header>

      <main id="inicio">
        <section className="venda-abertura" aria-labelledby="t-venda">
          <div className="venda-texto">
            <h1 id="t-venda">Seu negócio com a agenda aberta o dia todo, sem você parar o atendimento.</h1>
            <p className="venda-sub">
              Site com agenda online para clínicas, barbearias, salões e todo negócio de Joinville que atende com
              horário marcado. O cliente marca pelo celular, a qualquer hora, e o pedido chega pronto no seu WhatsApp.
              A gente monta tudo; você só atende.
            </p>
            <div className="venda-acoes">
              <a className="botao-principal" href={linkDemo} target="_blank" rel="noreferrer">
                Quero ver com o nome do meu negócio <Seta />
              </a>
              <p className="suave">Demonstração sem custo, montada para o seu negócio.</p>
              <ul className="segmentos" aria-label="Para quem é">
                {['Clínica de estética', 'Barbearia', 'Salão de beleza', 'Odontologia', 'Manicure', 'Fisioterapia'].map((s) => <li key={s}>{s}</li>)}
              </ul>
            </div>
          </div>

          <figure className="celular-demo">
            <div className="celular">
              <iframe src="/exemplo" title="Demonstração: site de uma clínica fictícia com agenda online" loading="lazy" />
            </div>
            <figcaption>Experimente: exemplo de uma clínica fictícia. Para uma barbearia ou um salão, mudam o nome, os serviços, as fotos e a cor.</figcaption>
          </figure>
        </section>

        <section className="incluido" id="incluido" aria-labelledby="t-incluido">
          <h2 id="t-incluido">O que o seu negócio recebe</h2>
          <div className="incluido-colunas">
            <div>
              <h3 className="faixa"><span className="faixa-ponto" data-tipo="ja" />Já funciona</h3>
              <ul className="lista-check">
                {hoje.map((i) => (
                  <li key={i.titulo}><span className="check"><Check /></span><div><strong>{i.titulo}</strong><p>{i.texto}</p></div></li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="faixa"><span className="faixa-ponto" data-tipo="breve" />Chegando nos próximos meses</h3>
              <ul className="lista-check breve">
                {emBreve.map((i) => (
                  <li key={i.titulo}><span className="check"><Check /></span><div><strong>{i.titulo}</strong><p>{i.texto}</p></div></li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section className="conta" aria-labelledby="t-conta">
          <h2 id="t-conta">Horário vago é dinheiro que não volta</h2>
          <p className="conta-linha">
            Um cliente que desiste por semana, num serviço de <strong>R$ 150</strong>,
            são <strong className="conta-total">R$ 600 por mês</strong> que o negócio deixa de receber.
          </p>
          <p className="suave">Conta de exemplo. Quem acha o seu negócio à noite e não consegue marcar na hora costuma marcar no próximo da lista.</p>
        </section>

        <section className="como" id="como" aria-labelledby="t-como">
          <h2 id="t-como">Como funciona</h2>
          <ol>
            {passos.map((p) => (
              <li key={p.titulo}><strong>{p.titulo}</strong><p>{p.texto}</p></li>
            ))}
          </ol>
        </section>

        <section className="perguntas" id="perguntas" aria-labelledby="t-perguntas">
          <h2 id="t-perguntas">Perguntas frequentes</h2>
          <div>
            {perguntas.map((q) => (
              <details key={q.p}>
                <summary>{q.p}</summary>
                <p>{q.r}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="venda-fim" aria-labelledby="t-fim">
          <h2 id="t-fim">Veja o seu negócio funcionando antes de decidir</h2>
          <p>Mande o nome do seu negócio no WhatsApp. A demonstração chega pronta, com os seus serviços e a sua nota do Google.</p>
          <a className="botao-principal" href={linkDemo} target="_blank" rel="noreferrer">Pedir minha demonstração <Seta /></a>
        </section>
      </main>

      <footer className="rodape">
        <p>Agenda Local · Joinville/SC</p>
        <p className="assinatura">Agenda online, implantada para você</p>
      </footer>
    </div>
  )
}
