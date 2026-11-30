import { useEffect, type CSSProperties } from 'react'

// Número do vendedor fica fora do git: defina VITE_WHATSAPP_VENDA no .env.local (só dígitos, com 55 e DDD).
const whatsappVenda = import.meta.env.VITE_WHATSAPP_VENDA || '5547900000000'

const msgDemo = 'Oi! Vi o Agenda Local e quero ver a demonstração com o nome da minha clínica.'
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
  { titulo: 'Site da clínica com agenda', texto: 'Nome, tratamentos, fotos, nota do Google e endereço numa página só, pronta para o link do Instagram e do Google.' },
  { titulo: 'Horários livres na primeira tela', texto: 'A paciente escolhe tratamento, dia e horário pelo celular, a qualquer hora, sem esperar resposta.' },
  { titulo: 'Pedido chega no seu WhatsApp', texto: 'Com nome, telefone, tratamento e horário já escritos. A recepção só confirma.' },
]

const emBreve = [
  { titulo: 'Lembrete na véspera', texto: 'Mensagem automática pelo WhatsApp oficial para quem aceitou receber, para reduzir faltas.' },
  { titulo: 'Pedido de avaliação no Google', texto: 'Depois do atendimento, um convite para avaliar, enviado a todas as pacientes atendidas.' },
  { titulo: 'Relatório do mês', texto: 'Agendamentos, faltas e avaliações novas, com a estimativa em reais.' },
]

const passos = [
  { titulo: 'Você vê a sua clínica funcionando', texto: 'Montamos uma demonstração com o nome, os tratamentos e a nota da sua clínica, sem custo.' },
  { titulo: 'A gente ajusta com você', texto: 'Tratamentos, durações, dias, horários, fotos e cor. Você não precisa mexer em nada.' },
  { titulo: 'O link vai para o ar', texto: 'Colocamos no perfil do Google e na bio do Instagram. A partir daí, a agenda fica aberta o dia todo.' },
]

const perguntas = [
  { p: 'Preciso entender de tecnologia?', r: 'Não. A implantação é feita por nós: você manda as informações e recebe o site funcionando.' },
  { p: 'Funciona com o WhatsApp que a clínica já usa?', r: 'Sim. O pedido de agendamento chega no número de WhatsApp que você já atende hoje.' },
  { p: 'A paciente precisa baixar algum aplicativo?', r: 'Não. É uma página que abre no navegador do celular.' },
  { p: 'Posso usar as fotos da minha clínica?', r: 'Deve. A demonstração usa imagens ilustrativas; no site final entram as fotos do seu espaço.' },
  { p: 'Quanto custa?', r: 'Depende do tamanho da clínica e do que você precisa. Conversamos pelo WhatsApp depois que você vir a demonstração.' },
]

export default function Venda() {
  useEffect(() => { document.title = 'Agenda Local · Agenda online para clínicas de Joinville' }, [])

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
            <h1 id="t-venda">Sua clínica com a agenda aberta o dia todo, sem a recepção parar.</h1>
            <p className="venda-sub">
              Site com agenda online para clínicas de Joinville. A paciente marca pelo celular, a qualquer hora,
              e o pedido chega pronto no seu WhatsApp. A gente monta tudo; você só atende.
            </p>
            <div className="venda-acoes">
              <a className="botao-principal" href={linkDemo} target="_blank" rel="noreferrer">
                Quero ver com o nome da minha clínica <Seta />
              </a>
              <p className="suave">Demonstração sem custo, montada para a sua clínica.</p>
            </div>
          </div>

          <figure className="celular-demo">
            <div className="celular">
              <iframe src="/exemplo" title="Demonstração: site de uma clínica fictícia com agenda online" loading="lazy" />
            </div>
            <figcaption>Experimente: esta é uma clínica fictícia de exemplo. Escolha um horário.</figcaption>
          </figure>
        </section>

        <section className="incluido" id="incluido" aria-labelledby="t-incluido">
          <h2 id="t-incluido">O que a sua clínica recebe</h2>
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
            Uma paciente que desiste por semana, num tratamento de <strong>R$ 150</strong>,
            são <strong className="conta-total">R$ 600 por mês</strong> que a clínica deixa de receber.
          </p>
          <p className="suave">Conta de exemplo. Quem acha a clínica à noite e não consegue marcar na hora costuma marcar na próxima da lista.</p>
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
          <h2 id="t-fim">Veja a sua clínica funcionando antes de decidir</h2>
          <p>Mande o nome da clínica no WhatsApp. A demonstração chega pronta, com os seus tratamentos e a sua nota do Google.</p>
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
