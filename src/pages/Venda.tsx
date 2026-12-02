import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import './venda.css'

// Número do vendedor fica fora do git: defina VITE_WHATSAPP_VENDA no .env.local (só dígitos, com 55 e DDD).
// No deploy o build falha sem ele (vite.config.ts); no computador cai num número de exemplo.
const whatsappVenda = import.meta.env.VITE_WHATSAPP_VENDA || '5547900000000'

const msgDemo = 'Oi! Vi o Agenda Local e quero ver a demonstração com o nome do meu negócio.'
const linkDemo = `https://wa.me/${whatsappVenda}?text=${encodeURIComponent(msgDemo)}`

const ESCALA = 280 / 390 // largura da tela do celular / largura real da página dentro dele
const BORDA = 10 // moldura do celular

const semMovimento = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

function Check() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  )
}

function Whats() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 2.2a9.7 9.7 0 0 0-8.4 14.6L2.3 21.7l5-1.3A9.7 9.7 0 1 0 12 2.2zm0 17.7c-1.5 0-2.9-.4-4.1-1.1l-.3-.2-3 .8.8-2.9-.2-.3A8 8 0 1 1 12 19.9zm4.4-6c-.2-.1-1.4-.7-1.7-.8-.2-.1-.4-.1-.5.1l-.8.9c-.1.2-.3.2-.5.1a6.6 6.6 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.5-.4h-.5c-.2 0-.4.1-.6.3-.2.2-.8.8-.8 2s.8 2.3.9 2.5c.1.2 1.6 2.5 4 3.5 1.5.6 2.1.7 2.8.6.5-.1 1.4-.6 1.6-1.1.2-.6.2-1 .1-1.1l-.4-.2z" />
    </svg>
  )
}

function Balao() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M20 11.5a8 8 0 0 1-11.7 7.1L4 20l1.4-4.1A8 8 0 1 1 20 11.5z" />
    </svg>
  )
}

/** true enquanto o elemento estiver na tela. */
function useNaTela<T extends Element>(limiar = 0.35) {
  const ref = useRef<T>(null)
  const [visivel, setVisivel] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => setVisivel(e.isIntersecting), { threshold: limiar })
    io.observe(el)
    return () => io.disconnect()
  }, [limiar])
  return [ref, visivel] as const
}

/* ---------------- Demo que se usa sozinha ---------------- */

type Janela = Window & typeof globalThis
type Pedido = { nome: string; servico: string; dia: string; hora: string }

type Modo = 'auto' | 'parado' | 'livre'
const VOLTAS = 2

function DemoAoVivo({ pausado }: { pausado: boolean }) {
  const iframeRef = useRef<HTMLIFrameElement>(null)
  const cursorRef = useRef<HTMLDivElement>(null)
  const pararRef = useRef(false)
  const visivelRef = useRef(true)
  const pausadoRef = useRef(pausado)
  const [pedido, setPedido] = useState<Pedido | null>(null)
  const [modo, setModo] = useState<Modo>(() => (semMovimento() ? 'parado' : 'auto'))
  const [rodada, setRodada] = useState(0)
  const [figRef, visivel] = useNaTela<HTMLElement>(0.2)

  useEffect(() => { visivelRef.current = visivel }, [visivel])
  useEffect(() => { pausadoRef.current = pausado }, [pausado])

  useEffect(() => {
    if (semMovimento()) return
    pararRef.current = false
    let cancelado = false
    const espera = (ms: number) => new Promise((r) => setTimeout(r, ms))
    const ativo = () => !cancelado && !pararRef.current

    async function esperarVez() {
      while (ativo() && (!visivelRef.current || document.hidden || pausadoRef.current)) await espera(400)
    }

    function moverPara(el: Element, dx = 0.5, dy = 0.5) {
      const r = el.getBoundingClientRect()
      const x = BORDA + (r.left + r.width * dx) * ESCALA
      const y = BORDA + (r.top + r.height * dy) * ESCALA
      const c = cursorRef.current
      if (c) c.style.transform = `translate(${x}px, ${y}px)`
    }

    async function tocar(el: HTMLElement, acionar = true) {
      moverPara(el)
      await espera(750)
      cursorRef.current?.classList.add('toque')
      if (acionar) el.click()
      await espera(260)
      cursorRef.current?.classList.remove('toque')
      await espera(250)
    }

    async function digitar(win: Janela, input: HTMLInputElement, texto: string) {
      const setter = Object.getOwnPropertyDescriptor(win.HTMLInputElement.prototype, 'value')?.set
      for (const ch of texto) {
        if (!ativo()) return
        setter?.call(input, input.value + ch)
        input.dispatchEvent(new win.Event('input', { bubbles: true }))
        await espera(55)
      }
    }

    function limpar(win: Janela, input: HTMLInputElement) {
      const setter = Object.getOwnPropertyDescriptor(win.HTMLInputElement.prototype, 'value')?.set
      setter?.call(input, '')
      input.dispatchEvent(new win.Event('input', { bubbles: true }))
    }

    async function rodar() {
      const iframe = iframeRef.current
      if (!iframe) return
      // espera a página de dentro montar
      for (let i = 0; i < 50 && ativo(); i++) {
        if (iframe.contentDocument?.querySelector('.horario')) break
        await espera(200)
      }
      const win = iframe.contentWindow as Janela | null
      const doc = iframe.contentDocument
      if (!win || !doc) return
      // qualquer mexida do visitante dentro do celular entrega o controle a ele
      const assumir = () => { pararRef.current = true; setPedido(null); setModo('livre') }
      doc.addEventListener('pointerdown', assumir, { once: true })
      doc.addEventListener('keydown', assumir, { once: true })

      await espera(1200)
      for (let volta = 0; volta < VOLTAS && ativo(); volta++) {
        await esperarVez()
        if (!ativo()) break
        win.scrollTo({ top: 0, behavior: 'smooth' })
        await espera(400)
        const dias = doc.querySelectorAll<HTMLButtonElement>('.dia')
        if (dias[1]) await tocar(dias[1])
        if (!ativo()) break
        const horarios = [...doc.querySelectorAll<HTMLButtonElement>('.horario')]
        const hora = horarios.find((b) => b.textContent === '15:00') ?? horarios[Math.min(3, horarios.length - 1)]
        if (!hora) break
        await tocar(hora)
        if (!ativo()) break
        await espera(350)
        const ficha = doc.querySelector('.ficha')
        if (ficha) win.scrollTo({ top: ficha.getBoundingClientRect().top + win.scrollY - 330, behavior: 'smooth' })
        await espera(800)
        const [nome, tel] = doc.querySelectorAll<HTMLInputElement>('.ficha input:not([type="checkbox"])')
        if (nome) { moverPara(nome, 0.2); await espera(700); await digitar(win, nome, 'Ana Paula') }
        if (tel && ativo()) { moverPara(tel, 0.2); await espera(600); await digitar(win, tel, '47999991234') }
        const botao = doc.querySelector<HTMLButtonElement>('.ficha button[type="submit"]')
        if (!botao || !ativo()) break
        await tocar(botao, false) // não envia de verdade: só mostra o pedido chegando
        const sel = doc.querySelector<HTMLSelectElement>('.agenda select')
        const diaEscolhido = doc.querySelector('.dia[aria-pressed="true"] span')?.textContent ?? ''
        setPedido({
          nome: 'Ana Paula',
          servico: sel?.selectedOptions[0]?.textContent?.split(' · ')[0] ?? '',
          dia: diaEscolhido,
          hora: hora.textContent ?? '',
        })
        await espera(4200)
        setPedido(null)
        if (!ativo()) break
        if (nome) limpar(win, nome)
        if (tel) limpar(win, tel)
        dias[0]?.click()
        win.scrollTo({ top: 0, behavior: 'smooth' })
        await espera(1500)
      }
      if (!cancelado && !pararRef.current) setModo('parado')
    }

    rodar()
    return () => { cancelado = true }
  }, [rodada])

  function testar() {
    pararRef.current = true
    setPedido(null)
    setModo('livre')
    requestAnimationFrame(() => iframeRef.current?.focus())
  }

  function verDeNovo() {
    setPedido(null)
    setModo(semMovimento() ? 'parado' : 'auto')
    setRodada((r) => r + 1)
  }

  return (
    <figure className="celular-demo" ref={figRef} data-modo={modo}>
      <div className="celular">
        <iframe key={rodada} ref={iframeRef} src="/exemplo" title="Demonstração: site de uma clínica fictícia com agenda online" />
        {modo === 'auto' && (
          <div className="cursor" ref={cursorRef} aria-hidden="true">
            <svg width="22" height="22" viewBox="0 0 24 24"><path d="M5 3l14 8.2-6.3 1.5L9.5 19z" fill="#1c1714" stroke="#fff" strokeWidth="1.6" strokeLinejoin="round" /></svg>
          </div>
        )}
        {modo !== 'livre' && (
          <button type="button" className="demo-testar" onClick={testar}>Testar você mesmo</button>
        )}
      </div>
      {/* visual apenas: a mesma frase se repetiria a cada volta para quem usa leitor de tela */}
      <div className={`notificacao${pedido ? ' chegou' : ''}`} aria-hidden="true">
        {pedido && (
          <>
            <span className="notif-icone"><Balao /></span>
            <div>
              <p className="notif-topo">WhatsApp do seu negócio · agora</p>
              <p className="notif-titulo">Novo pedido de agendamento</p>
              <p>{pedido.nome} · {pedido.servico}, {pedido.dia.toLowerCase()} às {pedido.hora}</p>
            </div>
          </>
        )}
      </div>
      <figcaption>
        {modo === 'auto' && 'Exemplo de uma clínica fictícia, se usando sozinho: o pedido chega pronto no WhatsApp do negócio.'}
        {modo === 'parado' && 'Exemplo de uma clínica fictícia. Toque em "Testar você mesmo" para marcar um horário.'}
        {modo === 'livre' && 'Agora é com você: escolha um serviço, um dia e um horário.'}
        {modo !== 'auto' && <> <button type="button" className="botao-texto" onClick={verDeNovo}>Ver a demonstração de novo</button></>}
      </figcaption>
    </figure>
  )
}

/* ---------------- Fundo vivo ---------------- */

function FundoVivo() {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = ref.current?.parentElement
    if (!el || semMovimento()) return
    let quadro = 0
    const mover = (e: PointerEvent) => {
      cancelAnimationFrame(quadro)
      quadro = requestAnimationFrame(() => {
        const r = el.getBoundingClientRect()
        el.style.setProperty('--mx', String((e.clientX - r.left) / r.width - 0.5))
        el.style.setProperty('--my', String((e.clientY - r.top) / r.height - 0.5))
      })
    }
    el.addEventListener('pointermove', mover)
    return () => { el.removeEventListener('pointermove', mover); cancelAnimationFrame(quadro) }
  }, [])
  return (
    <div className="fundo-vivo" ref={ref} aria-hidden="true">
      <span className="mancha m1" /><span className="mancha m2" /><span className="mancha m3" />
    </div>
  )
}

/* ---------------- Contador ---------------- */

function Contador({ ate, prefixo = '' }: { ate: number; prefixo?: string }) {
  const [ref, visivel] = useNaTela<HTMLSpanElement>(0.6)
  const [valor, setValor] = useState(ate)
  const jaFoi = useRef(false)
  useEffect(() => {
    if (!visivel || jaFoi.current || semMovimento()) return
    jaFoi.current = true
    const inicio = performance.now()
    let q = 0
    const passo = (t: number) => {
      const p = Math.min(1, (t - inicio) / 1400)
      setValor(Math.round(ate * (1 - Math.pow(1 - p, 4))))
      if (p < 1) q = requestAnimationFrame(passo)
    }
    q = requestAnimationFrame(passo)
    return () => cancelAnimationFrame(q)
  }, [visivel, ate])
  return <span ref={ref} className="contador">{prefixo}{valor}</span>
}

/* ---------------- História na rolagem ---------------- */

function TelaBusca() {
  return (
    <div className="tela tela-busca">
      <div className="busca-campo">estética perto de mim</div>
      <div className="busca-resultado">
        <p className="br-nome">Clínica Exemplo</p>
        <p className="br-nota"><span>★ 4,9</span> (120) · Clínica de estética</p>
        <p className="br-status">Fechado · abre amanhã às 9h</p>
        <span className="br-botao">Agendar online</span>
      </div>
      <div className="busca-resultado apagado">
        <p className="br-nome">Outra clínica</p>
        <p className="br-status">Fechado · ligue amanhã</p>
      </div>
    </div>
  )
}

function TelaAgenda() {
  return (
    <div className="tela tela-agenda">
      <p className="ta-titulo">Agende seu horário</p>
      <p className="ta-campo">Limpeza de pele · 60 min</p>
      <div className="ta-dias"><span>Hoje</span><span className="on">Amanhã</span><span>Qua</span></div>
      <div className="ta-horas">
        {['09:00', '10:00', '11:00', '14:00', '15:00', '16:00'].map((h) => <span key={h} className={h === '15:00' ? 'on' : ''}>{h}</span>)}
      </div>
      <span className="ta-botao">Confirmar · amanhã, 15:00</span>
    </div>
  )
}

function TelaConversa({ titulo, mensagens }: { titulo: string; mensagens: { de: 'ela' | 'voce'; texto: ReactNode; hora: string }[] }) {
  return (
    <div className="tela tela-conversa">
      <p className="tc-topo"><span className="tc-avatar" aria-hidden="true">{titulo[0]}</span>{titulo}</p>
      <div className="tc-msgs">
        {mensagens.map((m, i) => (
          <p key={i} className={`tc-msg ${m.de}`}>{m.texto}<small>{m.hora}</small></p>
        ))}
      </div>
    </div>
  )
}

const capitulos: { hora: string; titulo: string; texto: string; breve?: boolean; tela: ReactNode }[] = [
  {
    hora: '23:40',
    titulo: 'Ela acha o seu negócio no Google, tarde da noite.',
    texto: 'A recepção já fechou. Sem agenda online, ela teria que mandar mensagem e esperar até amanhã, e muita gente desiste no caminho.',
    tela: <TelaBusca />,
  },
  {
    hora: '23:41',
    titulo: 'Escolhe o serviço e o horário em segundos.',
    texto: 'Só aparecem os horários livres. Nada de conversa de ida e volta para achar um encaixe.',
    tela: <TelaAgenda />,
  },
  {
    hora: '23:42',
    titulo: 'O pedido chega pronto no seu WhatsApp.',
    texto: 'Com nome, telefone, serviço e horário. De manhã, você ou a recepção só confirmam.',
    tela: (
      <TelaConversa titulo="Ana Paula" mensagens={[
        { de: 'ela', hora: '23:42', texto: <>Olá! Quero agendar limpeza de pele amanhã às 15:00.<br />Nome: Ana Paula<br />WhatsApp: (47) 99999-1234</> },
        { de: 'voce', hora: '08:05', texto: 'Bom dia, Ana! Confirmado para amanhã às 15h. Até lá!' },
      ]} />
    ),
  },
  {
    hora: 'Na véspera',
    titulo: 'Ela recebe um lembrete e não esquece.',
    texto: 'Mensagem automática pelo WhatsApp oficial, só para quem aceitou receber.',
    breve: true,
    tela: (
      <TelaConversa titulo="Clínica Exemplo" mensagens={[
        { de: 'ela', hora: '18:00', texto: 'Oi, Ana! Lembrete: amanhã às 15:00, limpeza de pele. Responda 1 para confirmar ou 2 para remarcar.' },
        { de: 'voce', hora: '18:03', texto: '1' },
      ]} />
    ),
  },
]

const regrasAssistente = [
  { titulo: 'Só responde o que você cadastrou', texto: 'Serviços, preços, duração, endereço, regras e perguntas frequentes. Fora disso, ela diz que vai confirmar com você.' },
  { titulo: 'Só confirma horário gravado', texto: 'Ela marca na agenda de verdade. Se o horário foi ocupado, oferece outro. Nada de promessa de cabeça.' },
  { titulo: 'Chama você quando precisa', texto: 'Reclamação, pedido de desconto, dúvida de saúde ou cliente irritado: ela para e avisa você no privado.' },
  { titulo: 'Você segura o controle', texto: 'Respondeu pelo celular, ela pausa naquela conversa. E você pausa tudo quando quiser.' },
]

function Diferencial() {
  return (
    <section className="diferencial" id="assistente" aria-labelledby="t-assistente">
      <div className="dif-texto">
        <p className="dif-selo"><span className="selo-breve">Nosso diferencial</span><span>Em montagem com os primeiros clientes</span></p>
        <h2 id="t-assistente">A agenda que também atende o seu WhatsApp</h2>
        <p className="dif-intro">
          Uma assistente virtual no WhatsApp do seu negócio: responde o cliente na hora, confere a agenda e só confirma o
          horário depois de gravado. Feita para o seu tipo de negócio, só com o que você cadastrar.
        </p>
        <ol className="dif-regras">
          {regrasAssistente.map((r, i) => (
            <li key={r.titulo}><span className="dif-num" aria-hidden="true">{i + 1}</span><div><strong>{r.titulo}</strong><p>{r.texto}</p></div></li>
          ))}
        </ol>
        <p className="dif-nota">Atendimento identificado como assistente virtual, só para quem aceitou, pela API oficial do WhatsApp.</p>
        <BotaoWhats texto="Quero ser um dos primeiros" />
      </div>
      <figure className="dif-tela">
        <div className="palco-celular pequeno" aria-hidden="true">
          <TelaConversa titulo="Clínica Exemplo · assistente virtual" mensagens={[
            { de: 'voce', hora: '22:41', texto: 'Tem horário amanhã à tarde?' },
            { de: 'ela', hora: '22:41', texto: 'Oi! Sou a assistente virtual da Clínica Exemplo. Amanhã tenho 14:00 e 15:30. Qual prefere?' },
            { de: 'voce', hora: '22:42', texto: 'Quanto custa o peeling?' },
            { de: 'ela', hora: '22:42', texto: 'Esse valor eu vou confirmar com a dona e já te respondo.' },
          ]} />
        </div>
        <figcaption>Exemplo ilustrativo de conversa.</figcaption>
      </figure>
    </section>
  )
}

function Historia() {
  const [ativo, setAtivo] = useState(0)
  const passos = useRef<(HTMLLIElement | null)[]>([])
  useEffect(() => {
    const io = new IntersectionObserver((entradas) => {
      for (const e of entradas) if (e.isIntersecting) setAtivo(Number((e.target as HTMLElement).dataset.i))
    }, { rootMargin: '-45% 0px -45% 0px' })
    passos.current.forEach((p) => p && io.observe(p))
    return () => io.disconnect()
  }, [])
  return (
    <section className="historia" id="como" aria-labelledby="t-historia">
      <h2 id="t-historia">Como funciona, numa noite qualquer</h2>
      <div className="historia-grade">
        <div className="historia-palco" aria-hidden="true">
          <div className="palco-celular">
            {capitulos.map((c, i) => (
              <div key={c.hora} className="palco-tela" data-on={i === ativo}>{c.tela}</div>
            ))}
          </div>
        </div>
        <ol>
          {capitulos.map((c, i) => (
            <li key={c.hora} data-i={i} data-on={i === ativo} ref={(el) => { passos.current[i] = el }}>
              <p className="cap-hora">{c.hora}{c.breve && <span className="selo-breve">Também fazemos</span>}</p>
              <h3>{c.titulo}</h3>
              <p>{c.texto}</p>
              <div className="cap-tela" aria-hidden="true"><div className="palco-celular pequeno">{c.tela}</div></div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}

/* ---------------- Página ---------------- */

const hoje = [
  { titulo: 'Site do seu negócio com agenda', texto: 'Nome, serviços, fotos, nota do Google e endereço numa página só, pronta para o link do Instagram e do Google.' },
  { titulo: 'Horários livres na primeira tela', texto: 'O cliente escolhe serviço, profissional, dia e horário pelo celular, a qualquer hora, sem esperar resposta.' },
  { titulo: 'Pedido chega no seu WhatsApp', texto: 'Com nome, telefone, serviço e horário já escritos. Você ou a recepção só confirmam.' },
]

const tambem = [
  { titulo: 'Agenda sem horário duplo', texto: 'Quando alguém marca, o horário some da agenda na hora, para aquele profissional. Ninguém marca em cima de ninguém.' },
  { titulo: 'Folga, almoço e feriado', texto: 'Você bloqueia os horários em que não atende e eles somem da agenda para o cliente.' },
  { titulo: 'Lembrete na véspera', texto: 'Mensagem automática pelo WhatsApp oficial, só para quem aceitou receber.' },
  { titulo: 'Pedido de avaliação no Google', texto: 'Um convite para avaliar, enviado a todos os clientes atendidos.' },
  { titulo: 'Relatório do mês', texto: 'Agendamentos, faltas e avaliações novas, com a estimativa em reais.' },
]

const segmentos = ['Clínica de estética', 'Barbearia', 'Salão de beleza', 'Clínica odontológica', 'Manicure', 'Fisioterapia', 'Estúdio de tatuagem', 'Design de sobrancelhas']

const perguntas = [
  { p: 'Preciso entender de tecnologia?', r: 'Não. A implantação é feita por nós: você manda as informações e recebe o site funcionando.' },
  { p: 'Funciona com o WhatsApp que eu já uso?', r: 'Sim. O pedido de agendamento chega no número de WhatsApp que você já atende hoje.' },
  { p: 'Meu cliente precisa baixar algum aplicativo?', r: 'Não. É uma página que abre no navegador do celular.' },
  { p: 'Serve para o meu tipo de negócio?', r: 'Serve para quem atende com horário marcado: clínica de estética, barbearia, salão, odontologia, manicure, fisioterapia, estúdio de tatuagem. Cada negócio recebe o próprio site, adaptado ao que ele precisa: a barbearia, com escolha de barbeiro; a clínica, com a ficha que ela precisar.' },
  { p: 'Atendo na área da saúde. Dá para pedir os dados do paciente?', r: 'Dá. Adaptamos o site para clínicas e consultórios: uma ficha de saúde antes da primeira consulta, só com as perguntas que a sua clínica precisa, com o aviso e o consentimento do paciente, e visível só para a clínica. Cada especialidade pergunta coisas diferentes, então montamos a ficha junto com você. Dado de saúde tem proteção especial na LGPD: por isso pedimos só o necessário.' },
  { p: 'Posso usar as minhas fotos?', r: 'Deve. A demonstração usa imagens ilustrativas; no site final entram as fotos do seu espaço.' },
  { p: 'Quanto custa?', r: 'Depende do tamanho do negócio e do que você precisa. Conversamos pelo WhatsApp depois que você vir a demonstração.' },
]

function BotaoWhats({ claro = false, texto = 'Pedir minha demonstração no WhatsApp' }: { claro?: boolean; texto?: string }) {
  return (
    <a className={`botao-principal${claro ? ' claro' : ''}`} href={linkDemo} target="_blank" rel="noreferrer">
      <Whats />{texto}<span className="sr"> (abre o WhatsApp)</span>
    </a>
  )
}

/** Barra fixa no celular: aparece depois da abertura e some no bloco final. */
function BarraFixa() {
  const [mostrar, setMostrar] = useState(false)
  useEffect(() => {
    const abertura = document.getElementById('abertura')
    const fim = document.getElementById('fim')
    if (!abertura || !fim) return
    const estado = { abertura: true, fim: false }
    const io = new IntersectionObserver((entradas) => {
      for (const e of entradas) estado[e.target === abertura ? 'abertura' : 'fim'] = e.isIntersecting
      setMostrar(!estado.abertura && !estado.fim)
    })
    io.observe(abertura)
    io.observe(fim)
    return () => io.disconnect()
  }, [])
  return (
    <div className="barra-fixa" data-on={mostrar} inert={!mostrar}>
      <BotaoWhats texto="Pedir demonstração no WhatsApp" />
    </div>
  )
}

export default function Venda() {
  const [pausado, setPausado] = useState(false)
  useEffect(() => { document.title = 'Agenda Local · Agenda online para negócios de Joinville' }, [])

  return (
    <div className={`site venda${pausado ? ' pausado' : ''}`} style={{ '--marca': '#2d5a50', '--marca-texto': '#ffffff' } as CSSProperties}>
      <header className="topo">
        <a className="marca" href="#inicio" aria-label="Agenda Local, início">Agenda<span>Local</span></a>
        <nav aria-label="Seções">
          <a href="#incluido">O que inclui</a>
          <a href="#como">Como funciona</a>
          <a href="#perguntas">Perguntas</a>
        </nav>
        <a className="botao-whats" href={linkDemo} target="_blank" rel="noreferrer"><Whats />Pedir demonstração<span className="sr"> (abre o WhatsApp)</span></a>
      </header>

      <main id="inicio">
        <section className="venda-abertura" id="abertura" aria-labelledby="t-venda">
          <FundoVivo />
          <div className="venda-texto">
            <h1 id="t-venda">
              <span className="linha">Seu negócio com</span>{' '}
              <span className="linha">a agenda aberta</span>{' '}
              <span className="linha"><em>o dia todo</em>, sem você</span>{' '}
              <span className="linha">parar o atendimento.</span>
            </h1>
            <p className="venda-sub">
              Site com agenda online para clínicas, barbearias, salões e todo negócio de Joinville que atende com
              horário marcado. O cliente marca pelo celular, a qualquer hora, e o pedido chega pronto no seu WhatsApp.
            </p>
            <div className="venda-acoes">
              <BotaoWhats />
              <p className="quem">
                <img src="/fotos/victor.jpg" alt="" width="40" height="40" />
                <span>Demonstração sem custo, montada pelo <strong>Victor</strong>, de Joinville.</span>
              </p>
            </div>
          </div>
          <DemoAoVivo pausado={pausado} />
        </section>

        <div className="faixa-segmentos">
          <div className="faixa-trilho" aria-hidden="true">
            {[0, 1].map((n) => (
              <ul key={n}>
                {segmentos.map((s) => <li key={s}>{s}</li>)}
              </ul>
            ))}
          </div>
          <p className="sr">Para: {segmentos.join(', ')}.</p>
        </div>
        <div className="faixa-controle">
          <button type="button" className="pausar" onClick={() => setPausado((p) => !p)} aria-pressed={pausado}>
            {pausado ? 'Retomar animações' : 'Pausar animações'}
          </button>
        </div>

        <section className="incluido" id="incluido" aria-labelledby="t-incluido">
          <h2 id="t-incluido">O que o seu negócio recebe</h2>
          <p className="incluido-intro">
            Adaptamos o aplicativo ao que cada negócio atende: para a barbearia, escolha de barbeiro e horários
            rápidos; para a clínica odontológica ou o consultório, uma ficha de saúde com consentimento do paciente,
            montada junto com você. <a href="/exemplo-odontologico">Veja a demonstração odontológica</a> (clínica fictícia).
          </p>
          <div className="incluido-colunas">
            <div className="bloco-ja">
              <h3 className="faixa"><span className="faixa-ponto" data-tipo="ja" />Já funciona</h3>
              <ul className="lista-check">
                {hoje.map((i) => (
                  <li key={i.titulo}><span className="check"><Check /></span><div><strong>{i.titulo}</strong><p>{i.texto}</p></div></li>
                ))}
              </ul>
            </div>
            <div className="bloco-breve">
              <h3 className="faixa"><span className="faixa-ponto" data-tipo="breve" />Também fazemos para você</h3>
              <p className="breve-nota">Sob medida para o seu tipo de negócio, combinado na conversa. Para clínicas e consultórios, inclui a ficha de saúde do paciente.</p>
              <ul className="lista-check breve">
                {tambem.map((i) => (
                  <li key={i.titulo}><span className="check"><Check /></span><div><strong>{i.titulo}</strong><p>{i.texto}</p></div></li>
                ))}
              </ul>
              <p className="breve-mais">E mais: perfil do Google com o link de agendar, QR Code para o balcão, domínio próprio, link na bio do Instagram, tabela de preços e galeria de fotos.</p>
            </div>
          </div>
        </section>

        <Diferencial />

        <Historia />

        <section className="conta" aria-labelledby="t-conta">
          <div className="conta-dentro">
            <h2 id="t-conta">Horário vago é dinheiro que não volta</h2>
            <p className="conta-numero"><Contador ate={600} prefixo="R$ " /><small>por mês</small></p>
            <p className="conta-linha">
              É o que um negócio deixa de receber quando um cliente desiste por semana, num serviço de R$ 150.
            </p>
            <p className="conta-nota">Conta de exemplo. Quem acha o seu negócio à noite e não consegue marcar na hora costuma marcar no próximo da lista.</p>
            <BotaoWhats claro texto="Quero parar de perder horário" />
          </div>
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

        <section className="venda-fim" id="fim" aria-labelledby="t-fim">
          <div className="fim-texto">
            <h2 id="t-fim">Veja o seu negócio funcionando antes de decidir</h2>
            <p>Me mande o nome do seu negócio no WhatsApp. Eu monto a demonstração com os seus serviços e a sua nota do Google, sem custo e sem compromisso.</p>
            <BotaoWhats claro />
          </div>
          <figure className="fim-pessoa">
            <img src="/fotos/victor.jpg" alt="Victor dos Anjos" width="320" height="320" loading="lazy" />
            <figcaption><strong>Victor dos Anjos</strong>Joinville/SC · monta e acompanha cada site</figcaption>
          </figure>
        </section>
      </main>

      <footer className="rodape">
        <p>Agenda Local · Joinville/SC</p>
        <p className="assinatura">Agenda online, implantada para você</p>
      </footer>
      <BarraFixa />
    </div>
  )
}
