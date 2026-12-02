import { gerarHorarios } from './horarios'

/** 0 = domingo ... 6 = sábado. Padrão quando o JSON não informa: segunda a sábado. */
export const DIAS_PADRAO = [1, 2, 3, 4, 5, 6]

const nomesDia = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb']

function mesmoDia(a: Date, b: Date): boolean {
  return a.toDateString() === b.toDateString()
}

function minutosDoDia(d: Date): number {
  return d.getHours() * 60 + d.getMinutes()
}

function paraMinutos(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number)
  return h * 60 + m
}

/** Horários livres de um dia; no dia de hoje, esconde os que já começaram. */
export function horariosDoDia(
  abre: string,
  fecha: string,
  duracaoMin: number,
  dia: Date,
  agora: Date,
  ocupados: string[] = [],
): string[] {
  const todos = gerarHorarios(abre, fecha, duracaoMin, ocupados)
  if (!mesmoDia(dia, agora)) return todos
  const agoraMin = minutosDoDia(agora)
  return todos.filter((h) => paraMinutos(h) > agoraMin)
}

/** Os próximos `qtd` dias em que a clínica abre, a partir de hoje. */
export function proximosDiasAbertos(qtd: number, diasSemana: number[], hoje: Date): Date[] {
  if (diasSemana.length === 0) return []
  const dias: Date[] = []
  const d = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate())
  while (dias.length < qtd) {
    if (diasSemana.includes(d.getDay())) dias.push(new Date(d))
    d.setDate(d.getDate() + 1)
  }
  return dias
}

/** "Hoje", "Amanhã" ou "Qua 02/12". */
export function rotuloDia(dia: Date, hoje: Date): string {
  if (mesmoDia(dia, hoje)) return 'Hoje'
  const amanha = new Date(hoje)
  amanha.setDate(hoje.getDate() + 1)
  if (mesmoDia(dia, amanha)) return 'Amanhã'
  const nome = nomesDia[dia.getDay()]
  const dd = String(dia.getDate()).padStart(2, '0')
  const mm = String(dia.getMonth() + 1).padStart(2, '0')
  return `${nome[0].toUpperCase()}${nome.slice(1)} ${dd}/${mm}`
}

export function horaCurta(hhmm: string): string {
  const [h, m] = hhmm.split(':')
  return m === '00' ? `${Number(h)}h` : `${Number(h)}h${m}`
}

/** Situação da clínica agora, para a linha de status. */
export function situacaoAgora(
  expediente: { abre: string; fecha: string },
  diasSemana: number[],
  agora: Date,
): { aberto: boolean; texto: string } {
  const min = minutosDoDia(agora)
  const abreHoje = diasSemana.includes(agora.getDay())
  if (abreHoje && min >= paraMinutos(expediente.abre) && min < paraMinutos(expediente.fecha)) {
    return { aberto: true, texto: `Aberto agora · até ${horaCurta(expediente.fecha)}` }
  }
  const abre = horaCurta(expediente.abre)
  if (abreHoje && min < paraMinutos(expediente.abre)) {
    return { aberto: false, texto: `Fechado · abre hoje às ${abre}` }
  }
  const [proximo] = proximosDiasAbertos(1, diasSemana, new Date(agora.getTime() + 86_400_000))
  if (!proximo) return { aberto: false, texto: 'Fechado' }
  const rotulo = rotuloDia(proximo, agora)
  const quando = rotulo === 'Amanhã' ? 'amanhã' : rotulo.split(' ')[0].toLowerCase()
  return { aberto: false, texto: `Fechado · abre ${quando} às ${abre}` }
}

/** Texto claro ou escuro sobre `hex`, o que der mais contraste (WCAG). */
export function corDeTexto(hex: string, clara = '#ffffff', escura = '#1c1714'): string {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim())
  if (!m) return clara
  const n = parseInt(m[1], 16)
  const canal = (v: number) => {
    const c = v / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  }
  const lum = 0.2126 * canal((n >> 16) & 255) + 0.7152 * canal((n >> 8) & 255) + 0.0722 * canal(n & 255)
  const contrasteClara = 1.05 / (lum + 0.05)
  const contrasteEscura = (lum + 0.05) / 0.05
  return contrasteClara >= contrasteEscura ? clara : escura
}

/** Só dígitos; aceita DDD + número (10 ou 11 dígitos), com ou sem 55 na frente. */
export function telefoneValido(texto: string): boolean {
  const d = texto.replace(/\D/g, '').replace(/^55(?=\d{10,11}$)/, '')
  return /^\d{2}9?\d{8}$/.test(d)
}

/** Máscara (47) 99999-9999 enquanto a pessoa digita. */
export function formatarTelefone(texto: string): string {
  const d = texto.replace(/\D/g, '').slice(0, 11)
  if (d.length <= 2) return d.length ? `(${d}` : ''
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`
}

export function mensagemAgendamento(p: {
  nome: string
  telefone: string
  servico: string
  dia: string
  hora: string
  aceitaWhatsapp: boolean
  /** Nome de quem foi escolhido (ou de quem vai atender, se o sistema escolheu). */
  profissional?: string
}): string {
  const linhas = [
    `Olá! Quero agendar ${p.servico} ${p.dia === 'Hoje' || p.dia === 'Amanhã' ? p.dia.toLowerCase() : `na ${p.dia}`} às ${p.hora}${p.profissional ? ` com ${p.profissional}` : ''}.`,
    `Nome: ${p.nome}`,
    `WhatsApp: ${p.telefone}`,
  ]
  if (p.aceitaWhatsapp) linhas.push('Aceito receber lembrete e pedido de avaliação pelo WhatsApp.')
  return linhas.join('\n')
}
