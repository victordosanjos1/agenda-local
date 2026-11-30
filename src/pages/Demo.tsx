import { useState, type CSSProperties } from 'react'
import { useParams } from 'react-router'
import { buscarCliente } from '../clientes'
import { gerarHorarios } from '../lib/horarios'

function proximosDias(qtd: number): Date[] {
  const hoje = new Date()
  return Array.from({ length: qtd }, (_, i) => {
    const d = new Date(hoje)
    d.setDate(hoje.getDate() + i)
    return d
  })
}

const fmtDia = new Intl.DateTimeFormat('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit' })

export default function Demo() {
  const { slug = '' } = useParams()
  const cliente = buscarCliente(slug)
  const [servicoIdx, setServicoIdx] = useState(0)
  const [dia, setDia] = useState<Date | null>(null)
  const [hora, setHora] = useState<string | null>(null)

  if (!cliente) return <main className="pagina"><h1>Cliente não encontrado</h1></main>

  const servico = cliente.servicos[servicoIdx]
  // shortcut: sem backend, todos os horários aparecem livres; ligar ao Supabase quando houver agendamentos reais
  const horarios = gerarHorarios(cliente.expediente.abre, cliente.expediente.fecha, servico.duracaoMin)

  const texto = dia && hora
    ? `Olá! Quero agendar ${servico.nome} em ${fmtDia.format(dia)} às ${hora}.`
    : ''
  const linkConfirmar = `https://wa.me/${cliente.whatsapp}?text=${encodeURIComponent(texto)}`

  return (
    <main className="pagina" style={{ '--cor': cliente.corPrimaria } as CSSProperties}>
      <header>
        <p className="categoria">{cliente.categoria}</p>
        <h1>{cliente.nome}</h1>
        {cliente.notaGoogle && (
          <p className="nota">★ {cliente.notaGoogle.toFixed(1).replace('.', ',')} no Google · {cliente.avaliacoes} avaliações</p>
        )}
        <p className="endereco">{cliente.endereco}</p>
      </header>

      <section aria-labelledby="t-servico">
        <h2 id="t-servico">1. Escolha o serviço</h2>
        <div className="opcoes">
          {cliente.servicos.map((s, i) => (
            <button key={s.nome} aria-pressed={i === servicoIdx}
              onClick={() => { setServicoIdx(i); setHora(null) }}>
              {s.nome} <small>{s.duracaoMin} min</small>
            </button>
          ))}
        </div>
      </section>

      <section aria-labelledby="t-dia">
        <h2 id="t-dia">2. Escolha o dia</h2>
        <div className="opcoes">
          {proximosDias(7).map((d) => (
            <button key={d.toDateString()} aria-pressed={dia?.toDateString() === d.toDateString()}
              onClick={() => { setDia(d); setHora(null) }}>
              {fmtDia.format(d)}
            </button>
          ))}
        </div>
      </section>

      {dia && (
        <section aria-labelledby="t-hora">
          <h2 id="t-hora">3. Escolha o horário</h2>
          <div className="opcoes">
            {horarios.map((h) => (
              <button key={h} aria-pressed={h === hora} onClick={() => setHora(h)}>{h}</button>
            ))}
          </div>
        </section>
      )}

      {hora && (
        <a className="confirmar" href={linkConfirmar} target="_blank" rel="noreferrer">
          Confirmar {servico.nome} às {hora}
        </a>
      )}
    </main>
  )
}
