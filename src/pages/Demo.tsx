import { useEffect, useMemo, useRef, useState, type CSSProperties, type FormEvent } from 'react'
import { Link, useParams } from 'react-router'
import { buscarCliente, type Cliente } from '../clientes'
import { validarFicha, type FichaSaude, type RespostasFicha } from '../lib/ficha'
import { termoServico } from '../lib/termos'
import { agendar as gravarAgendamento, equipeDoNegocio, horariosLivres, instanteDoHorario, ocupacaoDoDia, semConflito, type Ocupacao, type Profissional } from '../lib/agendamentos'
import {
  DIAS_PADRAO,
  horaCurta,
  corDeTexto,
  formatarTelefone,
  horariosDoDia,
  mensagemAgendamento,
  proximosDiasAbertos,
  rotuloDia,
  situacaoAgora,
  telefoneValido,
} from '../lib/agenda'

const nomesDiaLongo = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado']

function Icone({ nome }: { nome: 'estrela' | 'whats' | 'mapa' | 'relogio' | 'seta' | 'ok' }) {
  const p = { width: 20, height: 20, viewBox: '0 0 24 24', 'aria-hidden': true as const, focusable: false as const }
  switch (nome) {
    case 'estrela':
      return <svg {...p} fill="currentColor"><path d="M12 2.8l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.2l-5.7 3.1 1.2-6.4-4.7-4.4 6.4-.8z" /></svg>
    case 'whats':
      return <svg {...p} fill="currentColor"><path d="M12 2.2a9.7 9.7 0 0 0-8.4 14.6L2.3 21.7l5-1.3A9.7 9.7 0 1 0 12 2.2zm0 17.7c-1.5 0-2.9-.4-4.1-1.1l-.3-.2-3 .8.8-2.9-.2-.3A8 8 0 1 1 12 19.9zm4.4-6c-.2-.1-1.4-.7-1.7-.8-.2-.1-.4-.1-.5.1l-.8.9c-.1.2-.3.2-.5.1a6.6 6.6 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.5-.4h-.5c-.2 0-.4.1-.6.3-.2.2-.8.8-.8 2s.8 2.3.9 2.5c.1.2 1.6 2.5 4 3.5 1.5.6 2.1.7 2.8.6.5-.1 1.4-.6 1.6-1.1.2-.6.2-1 .1-1.1l-.4-.2z" /></svg>
    case 'mapa':
      return <svg {...p} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z" /><circle cx="12" cy="10" r="2.4" /></svg>
    case 'relogio':
      return <svg {...p} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></svg>
    case 'seta':
      return <svg {...p} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
    case 'ok':
      return <svg {...p} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
  }
}

function linkWhats(cliente: Cliente, texto = '') {
  return `https://wa.me/${cliente.whatsapp}${texto ? `?text=${encodeURIComponent(texto)}` : ''}`
}

function textoDias(dias: number[]): string {
  const ord = [...dias].sort()
  const seguidos = ord.every((d, i) => i === 0 || d === ord[i - 1] + 1)
  if (seguidos && ord.length > 2) return `${nomesDiaLongo[ord[0]]} a ${nomesDiaLongo[ord[ord.length - 1]]}`
  return ord.map((d) => nomesDiaLongo[d]).join(', ')
}

/**
 * Ficha de saúde de clínicas. Só aparece em demonstração (`agendaOnline` desligado): as respostas ficam na tela,
 * não vão para o WhatsApp, para o banco nem para lugar nenhum. Quando a ficha real existir, ela precisa de tabela
 * própria, consentimento registrado e acesso só do dono (ver docs/produto.md).
 */
function FichaSaudeCampos({ ficha, primeira, setPrimeira, respostas, setRespostas, consentiu, setConsentiu, faltando, semConsentimento }: {
  ficha: FichaSaude
  primeira: boolean
  setPrimeira: (v: boolean) => void
  respostas: RespostasFicha
  setRespostas: (r: RespostasFicha) => void
  consentiu: boolean
  setConsentiu: (v: boolean) => void
  faltando: string[]
  semConsentimento: boolean
}) {
  const mudar = (id: string, parte: { sim?: boolean; detalhe?: string }) =>
    setRespostas({ ...respostas, [id]: { ...respostas[id], ...parte } })
  return (
    <fieldset className="campo ficha-saude" id="ficha-saude">
      <legend className="rotulo">{ficha.titulo ?? 'Ficha de saúde'}</legend>
      <div className="dias quebra" role="group" aria-label="Você já é paciente?">
        <button type="button" className="prof" aria-pressed={primeira} onClick={() => setPrimeira(true)}>Primeira consulta</button>
        <button type="button" className="prof" aria-pressed={!primeira} onClick={() => setPrimeira(false)}>Já sou paciente</button>
      </div>
      {primeira && (
        <div className="ficha-corpo">
          <p className="ficha-demo" role="note">
            <strong>Demonstração.</strong> Nada que você escrever aqui é enviado nem guardado. Na clínica de verdade, a ficha vai só para a clínica.
          </p>
          {ficha.aviso && <p className="ficha-aviso">{ficha.aviso}</p>}
          {ficha.perguntas.map((q) => {
            const r = respostas[q.id]
            const falta = faltando.includes(q.id)
            return (
              <div className="pergunta" key={q.id} data-falta={falta ? 'sim' : undefined}>
                <p id={`q-${q.id}`}>{q.texto}</p>
                {q.tipo === 'simnao' ? (
                  <>
                    <div className="dias sim-nao" role="group" aria-labelledby={`q-${q.id}`}>
                      <button type="button" className="prof" aria-pressed={r?.sim === true} onClick={() => mudar(q.id, { sim: true })}>Sim</button>
                      <button type="button" className="prof" aria-pressed={r?.sim === false} onClick={() => mudar(q.id, { sim: false })}>Não</button>
                    </div>
                    {r?.sim === true && q.detalhe && (
                      <input value={r.detalhe ?? ''} onChange={(e) => mudar(q.id, { detalhe: e.target.value })}
                        placeholder={q.detalhe} aria-label={`${q.texto} ${q.detalhe}`} maxLength={200} />
                    )}
                  </>
                ) : (
                  <input value={r?.detalhe ?? ''} onChange={(e) => mudar(q.id, { detalhe: e.target.value })}
                    aria-labelledby={`q-${q.id}`} maxLength={200} />
                )}
                {falta && <span className="erro" role="alert">{r?.sim === true ? 'Conte mais, por favor.' : 'Responda esta pergunta.'}</span>}
              </div>
            )
          })}
          <label className="aceite">
            <input id="ficha-consentimento" type="checkbox" checked={consentiu} onChange={(e) => setConsentiu(e.target.checked)} />
            <span>{ficha.consentimento}</span>
          </label>
          {semConsentimento && <span className="erro" role="alert">Marque a autorização para continuar.</span>}
        </div>
      )}
    </fieldset>
  )
}

function Agendamento({ cliente, servicoIdx, setServicoIdx }: {
  cliente: Cliente
  servicoIdx: number
  setServicoIdx: (i: number) => void
}) {
  const [agora] = useState(() => new Date())
  const diasSemana = cliente.diasSemana ?? DIAS_PADRAO
  const dias = useMemo(() => proximosDiasAbertos(7, diasSemana, agora), [diasSemana, agora])
  // à noite, "Hoje" já não tem horário: abre no primeiro dia em que a clínica ainda atende
  const [diaInicial] = useState(() => {
    const i = dias.findIndex((d) => horariosDoDia(cliente.expediente.abre, cliente.expediente.fecha, cliente.servicos[0]?.duracaoMin ?? 30, d, agora).length > 0)
    return i < 0 ? 0 : i
  })
  const [diaIdx, setDiaIdx] = useState(diaInicial)
  const hojeEncerrou = diaInicial > 0 && dias[0]?.toDateString() === agora.toDateString()
  // a hora escolhida vale só para o tratamento em que foi escolhida
  const [escolha, setEscolha] = useState<{ servico: number; hora: string } | null>(null)
  const [nome, setNome] = useState('')
  const [telefone, setTelefone] = useState('')
  const [aceita, setAceita] = useState(false)
  const [erros, setErros] = useState<{ nome?: string; telefone?: string }>({})
  const [enviado, setEnviado] = useState(false)
  const [ocupados, setOcupados] = useState<Ocupacao[]>([])
  const [enviando, setEnviando] = useState(false)
  const [erroServidor, setErroServidor] = useState<string | null>(null)
  const [equipeBanco, setEquipeBanco] = useState<Profissional[]>([])
  const [profId, setProfId] = useState('') // vazio = sem preferência
  const [atendente, setAtendente] = useState<string | undefined>()
  const nomeRef = useRef<HTMLInputElement>(null)
  const telRef = useRef<HTMLInputElement>(null)
  // ficha de saúde (só em demonstração)
  const ficha = cliente.fichaSaude && !cliente.agendaOnline ? cliente.fichaSaude : null
  const [primeira, setPrimeira] = useState(true)
  const [respostas, setRespostas] = useState<RespostasFicha>({})
  const [consentiu, setConsentiu] = useState(false)
  const [errosFicha, setErrosFicha] = useState<{ faltando: string[]; semConsentimento: boolean }>({ faltando: [], semConsentimento: false })

  const servico = cliente.servicos[servicoIdx]
  const hora = escolha?.servico === servicoIdx ? escolha.hora : null
  const setHora = (h: string | null) => setEscolha(h ? { servico: servicoIdx, hora: h } : null)
  const dia = dias[diaIdx]
  // quem atende: do banco quando a agenda é online; senão do JSON (a página mostra, mas não trava horário)
  const equipe: Profissional[] = equipeBanco.length > 0
    ? equipeBanco
    : (cliente.profissionais ?? []).map((pr) => ({
        id: pr.nome, nome: pr.nome, servicos: pr.servicos ?? cliente.servicos.map((s) => s.nome),
        abre: pr.expediente?.abre, fecha: pr.expediente?.fecha, dias_semana: pr.diasSemana,
      }))
  const elegiveis = equipe.filter((pr) => pr.servicos.includes(servico.nome))
  const escolhido = elegiveis.find((pr) => pr.id === profId)
  const base = dia
    ? horariosDoDia(cliente.expediente.abre, cliente.expediente.fecha, servico.duracaoMin, dia, agora)
    : []
  const horarios = !dia
    ? []
    : equipe.length > 0
      ? horariosLivres(base, dia, servico.duracaoMin, cliente.agendaOnline ? ocupados : [], escolhido ? [escolhido] : elegiveis,
          { abre: cliente.expediente.abre, fecha: cliente.expediente.fecha, dias: diasSemana })
      : semConflito(base, dia, servico.duracaoMin, ocupados)
  const rotulo = dia ? rotuloDia(dia, agora) : ''

  // com agenda online, busca no banco o que já está ocupado no dia escolhido
  const [recarga, setRecarga] = useState(0)
  useEffect(() => {
    if (!cliente.agendaOnline || !dia) return
    let ativo = true
    ocupacaoDoDia(cliente.slug, dia).then((o) => { if (ativo) setOcupados(o) })
    return () => { ativo = false }
  }, [cliente.agendaOnline, cliente.slug, dia, recarga])

  useEffect(() => {
    if (!cliente.agendaOnline) return
    let ativo = true
    equipeDoNegocio(cliente.slug).then((e) => { if (ativo) setEquipeBanco(e) })
    return () => { ativo = false }
  }, [cliente.agendaOnline, cliente.slug])

  function escolherHora(h: string, deVerdade: boolean) {
    setHora(h)
    setEnviado(false)
    setErroServidor(null)
    // a demo automática da página de venda clica por script: não rouba o foco de quem está na página
    if (deVerdade) requestAnimationFrame(() => nomeRef.current?.focus({ preventScroll: true }))
  }

  async function enviar(e: FormEvent) {
    e.preventDefault()
    if (enviando) return
    const novos: typeof erros = {}
    if (nome.trim().length < 2) novos.nome = 'Escreva seu nome para a clínica saber quem vem.'
    if (!telefoneValido(telefone)) novos.telefone = 'Confira o número: DDD e celular, como (47) 99999-1234.'
    setErros(novos)
    const v = ficha && primeira ? validarFicha(ficha, respostas, consentiu) : null
    setErrosFicha({ faltando: v?.faltando ?? [], semConsentimento: v?.semConsentimento ?? false })
    if (Object.keys(novos).length || (v && !v.ok) || !hora) {
      // leva a pessoa ao primeiro problema: com o botão lá embaixo, o erro ficaria fora da tela
      const alvo = novos.nome ? nomeRef.current
        : novos.telefone ? telRef.current
        : v?.faltando[0] ? document.querySelector<HTMLElement>(`#q-${v.faltando[0]} + .sim-nao button, #q-${v.faltando[0]} ~ input`)
        : v?.semConsentimento ? document.getElementById('ficha-consentimento')
        : null
      alvo?.focus({ preventScroll: true })
      alvo?.scrollIntoView({ block: 'center', behavior: 'smooth' })
      return
    }
    // quem vai atender: o escolhido ou, com agenda online e "sem preferência", quem o servidor sorteou
    let quem = escolhido?.nome
    if (cliente.agendaOnline) {
      setEnviando(true)
      setErroServidor(null)
      const r = await gravarAgendamento({
        slug: cliente.slug, servico: servico.nome, inicio: instanteDoHorario(dia, hora),
        profissionalId: equipeBanco.length > 0 ? escolhido?.id : null,
        nome: nome.trim(), telefone, aceitaWhatsapp: aceita,
      })
      setEnviando(false)
      setRecarga((n) => n + 1)
      if (!r.ok) {
        setErroServidor(r.texto)
        if (['horario_ocupado', 'horario_passado', 'horario_bloqueado', 'fora_do_expediente'].includes(r.codigo)) setHora(null)
        return
      }
      quem = r.profissional ?? quem
    }
    setAtendente(quem)
    const texto = mensagemAgendamento({ nome: nome.trim(), telefone, servico: servico.nome, dia: rotulo, hora, aceitaWhatsapp: aceita, profissional: quem })
    window.open(linkWhats(cliente, texto), '_blank', 'noopener')
    setEnviado(true)
  }

  if (enviado && hora) {
    return (
      <div className="agenda" id="agendar">
        <div className="agenda-feito" role="status">
          <span className="feito-icone"><Icone nome="ok" /></span>
          <h2>{cliente.agendaOnline ? 'Horário reservado' : 'Pedido enviado'}</h2>
          <p>{servico.nome}, {rotulo.toLowerCase() === 'hoje' || rotulo === 'Amanhã' ? rotulo.toLowerCase() : rotulo} às {hora}{atendente ? ` com ${atendente}` : ''}. {cliente.agendaOnline ? `Seu horário está reservado. Se algo mudar, a ${cliente.nomeCurto ?? cliente.nome} avisa pelo WhatsApp.` : `A ${cliente.nomeCurto ?? cliente.nome} confirma pelo WhatsApp.`}</p>
          <p className="suave">Se o WhatsApp não abriu, <a href={linkWhats(cliente, mensagemAgendamento({ nome, telefone, servico: servico.nome, dia: rotulo, hora, aceitaWhatsapp: aceita, profissional: atendente }))} target="_blank" rel="noreferrer">toque aqui</a>.</p>
          <button type="button" className="botao-texto" onClick={() => { setEnviado(false); setHora(null) }}>Agendar outro horário</button>
        </div>
      </div>
    )
  }

  return (
    <form className="agenda" id="agendar" onSubmit={enviar} noValidate aria-labelledby="t-agendar">
      <h2 id="t-agendar">Agende seu horário</h2>

      <label className="campo">
        <span className="rotulo">{termoServico(cliente.categoria).um}</span>
        <select value={servicoIdx} onChange={(e) => setServicoIdx(Number(e.target.value))}>
          {cliente.servicos.map((s, i) => (
            <option key={s.nome} value={i}>{s.nome} · {s.duracaoMin} min</option>
          ))}
        </select>
      </label>

      {elegiveis.length > 1 && (
        <fieldset className="campo">
          <legend className="rotulo">Profissional</legend>
          <div className="dias quebra">
            {[{ id: '', nome: 'Sem preferência' }, ...elegiveis].map((pr) => (
              <button key={pr.id || 'qualquer'} type="button" className="prof" aria-pressed={pr.id === (escolhido?.id ?? '')}
                onClick={() => { setProfId(pr.id); setHora(null) }}>
                <span>{pr.nome}</span>
              </button>
            ))}
          </div>
        </fieldset>
      )}

      <fieldset className="campo">
        <legend className="rotulo">Dia</legend>
        {hojeEncerrou && (
          <p className="aviso-dia">Hoje o atendimento já terminou. Mostramos os horários a partir de {rotuloDia(dias[diaInicial], agora).toLowerCase()}.</p>
        )}
        <div className="dias rola">
          {dias.map((d, i) => {
            const r = rotuloDia(d, agora)
            const [linha1, linha2] = r.includes(' ') ? r.split(' ') : [r, `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`]
            return (
              <button key={d.toDateString()} type="button" className="dia" aria-pressed={i === diaIdx}
                onClick={() => { setDiaIdx(i); setHora(null) }}>
                <span>{linha1}</span><small>{linha2}</small>
              </button>
            )
          })}
        </div>
      </fieldset>

      <fieldset className="campo">
        <legend className="rotulo">Horário</legend>
        {horarios.length > 0 ? (
          <div className="horarios">
            {horarios.map((h) => (
              <button key={h} type="button" className="horario" aria-pressed={h === hora} onClick={(e) => escolherHora(h, e.nativeEvent.isTrusted)}>{h}</button>
            ))}
          </div>
        ) : (
          <p className="vazio">
            Sem horários livres {rotulo === 'Hoje' ? 'hoje' : 'neste dia'}.{' '}
            {diaIdx + 1 < dias.length && (
              <button type="button" className="botao-texto" onClick={() => setDiaIdx(diaIdx + 1)}>Ver {rotuloDia(dias[diaIdx + 1], agora).toLowerCase()}</button>
            )}
          </p>
        )}
      </fieldset>

      <div className="ficha" data-aberta={hora ? 'sim' : 'nao'} inert={!hora}>
        <div className="ficha-dentro">
          <label className="campo">
            <span className="rotulo">Seu nome</span>
            <input ref={nomeRef} value={nome} onChange={(e) => setNome(e.target.value)} autoComplete="name"
              aria-invalid={!!erros.nome} aria-describedby={erros.nome ? 'erro-nome' : undefined} />
            {erros.nome && <span className="erro" id="erro-nome" role="alert">{erros.nome}</span>}
          </label>
          <label className="campo">
            <span className="rotulo">WhatsApp</span>
            <input ref={telRef} value={telefone} onChange={(e) => setTelefone(formatarTelefone(e.target.value))} inputMode="tel" autoComplete="tel-national"
              placeholder="(47) 99999-1234" aria-invalid={!!erros.telefone} aria-describedby={erros.telefone ? 'erro-tel' : undefined} />
            {erros.telefone && <span className="erro" id="erro-tel" role="alert">{erros.telefone}</span>}
          </label>
          <label className="aceite">
            <input type="checkbox" checked={aceita} onChange={(e) => setAceita(e.target.checked)} />
            <span>Quero receber lembrete do horário e pedido de avaliação pelo WhatsApp.</span>
          </label>
          {ficha && (
            <FichaSaudeCampos ficha={ficha} primeira={primeira} setPrimeira={setPrimeira}
              respostas={respostas} setRespostas={setRespostas} consentiu={consentiu} setConsentiu={setConsentiu}
              faltando={errosFicha.faltando} semConsentimento={errosFicha.semConsentimento} />
          )}
          {erroServidor && <p className="erro" role="alert">{erroServidor}</p>}
          {hora && (
            <p className="resumo">{servico.nome} · {rotulo === 'Hoje' || rotulo === 'Amanhã' ? rotulo.toLowerCase() : rotulo}, {hora}{escolhido ? ` · com ${escolhido.nome}` : ''}</p>
          )}
          <button type="submit" className="botao-principal" disabled={enviando} aria-busy={enviando}>
            <Icone nome="whats" />
            Confirmar · {rotulo === 'Hoje' || rotulo === 'Amanhã' ? rotulo.toLowerCase() : rotulo}, {hora ?? ''}
          </button>
          <p className="depois">
            {cliente.agendaOnline
              ? `Seu horário fica reservado na hora. A ${cliente.nomeCurto ?? cliente.nome} avisa pelo WhatsApp se precisar mudar.`
              : `Ao confirmar, abrimos o WhatsApp com o seu pedido pronto. A ${cliente.nomeCurto ?? cliente.nome} responde no próximo expediente.`}
          </p>
        </div>
      </div>
    </form>
  )
}

export default function Demo() {
  const { slug = '' } = useParams()
  const cliente = buscarCliente(slug)
  const [servicoIdx, setServicoIdx] = useState(0)
  const [agora] = useState(() => new Date())

  useEffect(() => {
    if (cliente) document.title = `${cliente.nomeCurto ?? cliente.nome} · Agende online`
  }, [cliente])

  if (!cliente) {
    return (
      <main className="nao-encontrada">
        <h1>Clínica não encontrada</h1>
        <p>Confira o endereço da página. <Link to="/">Conhecer o Agenda Local</Link></p>
      </main>
    )
  }

  const diasSemana = cliente.diasSemana ?? DIAS_PADRAO
  const status = situacaoAgora(cliente.expediente, diasSemana, agora)
  const nomeCurto = cliente.nomeCurto ?? cliente.nome
  const estilo = { '--marca': cliente.corPrimaria, '--marca-texto': corDeTexto(cliente.corPrimaria) } as CSSProperties
  const mapa = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${cliente.nome}, ${cliente.endereco}, ${cliente.cidade}`)}`
  const nota = cliente.notaGoogle && cliente.avaliacoes
    ? `${cliente.notaGoogle.toFixed(1).replace('.', ',')} · ${cliente.avaliacoes} avaliações no Google`
    : null

  function agendar(i: number) {
    setServicoIdx(i)
    document.getElementById('agendar')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <div className="site" style={estilo}>
      <header className="topo">
        <a className="marca" href="#inicio">{nomeCurto}</a>
        <nav aria-label="Seções">
          <a href="#tratamentos">{termoServico(cliente.categoria).varios}</a>
          <a href="#clinica">A clínica</a>
          <a href="#onde">Onde estamos</a>
        </nav>
        <a className="botao-whats" href={linkWhats(cliente)} target="_blank" rel="noreferrer">
          <Icone nome="whats" /><span>WhatsApp</span>
        </a>
      </header>

      <main id="inicio">
        <section className="abertura" aria-labelledby="t-chamada">
          <div className="foto-topo">
            {cliente.fotos?.topo && (
              <img src={cliente.fotos.topo} srcSet={cliente.fotos.topoPequena ? `${cliente.fotos.topoPequena} 800w, ${cliente.fotos.topo} 1600w` : undefined}
                sizes="(min-width: 1040px) 1200px, 100vw" alt="" fetchPriority="high" />
            )}
            <div className="abertura-texto">
              <p className="categoria">{cliente.categoria} · {cliente.cidade}</p>
              <h1 id="t-chamada">{cliente.chamada ?? `${cliente.categoria} em ${cliente.cidade}`}</h1>
              <ul className="selos">
                {nota && <li><Icone nome="estrela" />{nota}</li>}
                <li data-aberto={status.aberto ? 'sim' : 'nao'}><span className="ponto" aria-hidden="true" />{status.texto}</li>
              </ul>
            </div>
            {cliente.fotos?.ilustrativas && <span className="ilustrativa">Imagem ilustrativa</span>}
          </div>
          <Agendamento cliente={cliente} servicoIdx={servicoIdx} setServicoIdx={setServicoIdx} />
        </section>

        <section className="tratamentos" id="tratamentos" aria-labelledby="t-trat">
          <h2 id="t-trat">{termoServico(cliente.categoria).varios}</h2>
          <ul>
            {cliente.servicos.map((s, i) => (
              <li key={s.nome}>
                <div>
                  <h3>{s.nome}</h3>
                  {s.descricao && <p>{s.descricao}</p>}
                </div>
                <span className="duracao"><Icone nome="relogio" />{s.duracaoMin} min</span>
                <button type="button" className="botao-linha" onClick={() => agendar(i)}>
                  Agendar<span className="sr"> {s.nome}</span><Icone nome="seta" />
                </button>
              </li>
            ))}
          </ul>
        </section>

        <section className="clinica" id="clinica" aria-labelledby="t-clinica">
          {cliente.fotos?.ambiente && (
            <figure>
              <img src={cliente.fotos.ambientePequena ?? cliente.fotos.ambiente} alt="" loading="lazy" />
              {cliente.fotos.ilustrativas && <figcaption>Imagem ilustrativa</figcaption>}
            </figure>
          )}
          <div>
            <h2 id="t-clinica">{cliente.nome}</h2>
            {cliente.sobre && <p className="sobre">{cliente.sobre}</p>}
            {nota && (
              <p className="nota-grande">
                <span className="estrelas" aria-hidden="true">{[0, 1, 2, 3, 4].map((i) => <Icone key={i} nome="estrela" />)}</span>
                {nota}
              </p>
            )}
            <a className="botao-principal largo-auto" href="#agendar">Agendar agora</a>
          </div>
        </section>

        <section className="onde" id="onde" aria-labelledby="t-onde">
          <h2 id="t-onde">Onde estamos</h2>
          <dl>
            <div><dt><Icone nome="mapa" />Endereço</dt><dd>{cliente.endereco}, {cliente.cidade}</dd></div>
            <div><dt><Icone nome="relogio" />Horário</dt><dd>De {textoDias(diasSemana)}, das {horaCurta(cliente.expediente.abre)} às {horaCurta(cliente.expediente.fecha)}</dd></div>
            <div><dt><Icone nome="whats" />WhatsApp</dt><dd>{formatarTelefone(cliente.whatsapp.replace(/^55/, ''))}</dd></div>
          </dl>
          <div className="onde-acoes">
            <a className="botao-secundario" href={mapa} target="_blank" rel="noreferrer"><Icone nome="mapa" />Como chegar</a>
            <a className="botao-secundario" href={linkWhats(cliente)} target="_blank" rel="noreferrer"><Icone nome="whats" />Chamar no WhatsApp</a>
          </div>
        </section>
      </main>

      <footer className="rodape">
        <p>{cliente.nome} · {cliente.cidade}</p>
        <p className="assinatura">Agenda online por Agenda Local</p>
      </footer>
    </div>
  )
}
