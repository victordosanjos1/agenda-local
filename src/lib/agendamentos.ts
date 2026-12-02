import { supabase } from './supabase'

/** Intervalo já ocupado, em instantes (ISO 8601). Nunca traz nome nem telefone de ninguém. */
export type Ocupacao = {
  /** Nulo = vale para o negócio inteiro (feriado). Ausente = agenda sem profissionais. */
  profissional_id?: string | null
  inicio: string
  fim: string
}

/** Quem atende. `abre`, `fecha` e `dias_semana` vazios = iguais aos do negócio. */
export type Profissional = {
  id: string
  nome: string
  servicos: string[]
  abre?: string | null
  fecha?: string | null
  dias_semana?: number[] | null
}

/**
 * Início do horário "HH:MM" no dia `dia`, na hora de Brasília (-03:00, sem horário de verão desde 2019).
 * Fixo de propósito: o servidor confere o expediente na hora do negócio, não na do aparelho de quem vê.
 */
export function instanteDoHorario(dia: Date, hhmm: string): Date {
  return new Date(`${chaveDoDia(dia)}T${hhmm}:00-03:00`)
}

/** Tira os horários que se sobrepõem a algum atendimento já marcado. */
export function semConflito(horarios: string[], dia: Date, duracaoMin: number, ocupados: Ocupacao[]): string[] {
  if (ocupados.length === 0) return horarios
  const faixas = ocupados.map((o) => [new Date(o.inicio).getTime(), new Date(o.fim).getTime()] as const)
  return horarios.filter((h) => {
    const ini = instanteDoHorario(dia, h).getTime()
    const fim = ini + duracaoMin * 60_000
    return !faixas.some(([a, b]) => ini < b && a < fim)
  })
}

function minutos(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number)
  return h * 60 + m
}

/**
 * Horários em que ALGUM dos profissionais de `equipe` está livre: dentro do horário e dos dias dele,
 * sem atendimento nem bloqueio por cima. Com um profissional só, é a agenda dele; com vários e
 * "sem preferência", o horário aparece se pelo menos um estiver livre.
 */
export function horariosLivres(
  horarios: string[],
  dia: Date,
  duracaoMin: number,
  ocupados: Ocupacao[],
  equipe: Profissional[],
  negocio: { abre: string; fecha: string; dias: number[] },
): string[] {
  return horarios.filter((h) => {
    const ini = instanteDoHorario(dia, h).getTime()
    const fim = ini + duracaoMin * 60_000
    const iniMin = minutos(h)
    return equipe.some((p) => {
      if (!(p.dias_semana ?? negocio.dias).includes(dia.getDay())) return false
      if (iniMin < minutos(p.abre ?? negocio.abre) || iniMin + duracaoMin > minutos(p.fecha ?? negocio.fecha)) return false
      return !ocupados.some((o) => {
        if (o.profissional_id != null && o.profissional_id !== p.id) return false
        return ini < new Date(o.fim).getTime() && new Date(o.inicio).getTime() < fim
      })
    })
  })
}

/** "2026-12-02", no dia local (não em UTC, que viraria o dia errado à noite). */
export function chaveDoDia(dia: Date): string {
  const mm = String(dia.getMonth() + 1).padStart(2, '0')
  const dd = String(dia.getDate()).padStart(2, '0')
  return `${dia.getFullYear()}-${mm}-${dd}`
}

const mensagens: Record<string, string> = {
  horario_ocupado: 'Esse horário acabou de ser ocupado. Escolha outro, por favor.',
  fora_do_expediente: 'Esse horário está fora do atendimento. Escolha outro.',
  horario_passado: 'Esse horário já passou. Escolha outro.',
  horario_longe: 'Ainda não aceitamos agendamento tão adiante. Escolha uma data mais próxima.',
  horario_bloqueado: 'Nesse horário não há atendimento. Escolha outro, por favor.',
  profissional_invalido: 'Esse profissional não faz esse tratamento. Escolha outro.',
  muitos_agendamentos: 'Você já tem 3 horários marcados aqui. Fale com a gente pelo WhatsApp para mudar.',
  nome_invalido: 'Confira o nome informado.',
  telefone_invalido: 'Confira o número: DDD e celular, como (47) 99999-1234.',
  servico_invalido: 'Esse tratamento não está disponível para agendamento.',
  negocio_indisponivel: 'O agendamento online não está disponível agora.',
}

/** Transforma o erro do banco em uma frase para a pessoa; erro desconhecido vira mensagem genérica. */
export function mensagemDoErro(erro: unknown): { codigo: string; texto: string } {
  const bruto = erro && typeof erro === 'object' && 'message' in erro ? String((erro as { message: unknown }).message) : ''
  const codigo = Object.keys(mensagens).find((c) => bruto.includes(c)) ?? 'desconhecido'
  return { codigo, texto: mensagens[codigo] ?? 'Não foi possível confirmar agora. Tente de novo ou chame no WhatsApp.' }
}

/** Intervalos ocupados do dia. Falha de rede ou banco: lista vazia (o servidor ainda barra conflito ao agendar). */
export async function ocupacaoDoDia(slug: string, dia: Date): Promise<Ocupacao[]> {
  if (!supabase) return []
  const { data, error } = await supabase.rpc('ocupacao_do_dia', { p_slug: slug, p_dia: chaveDoDia(dia) })
  if (error || !Array.isArray(data)) return []
  return data as Ocupacao[]
}

/** Equipe do negócio no banco. Falha ou sem agenda online: lista vazia. */
export async function equipeDoNegocio(slug: string): Promise<Profissional[]> {
  if (!supabase) return []
  const { data, error } = await supabase.rpc('equipe_do_negocio', { p_slug: slug })
  if (error || !Array.isArray(data)) return []
  return data as Profissional[]
}

export type DadosAgendamento = {
  slug: string
  servico: string
  /** Em branco = sem preferência: o servidor escolhe o primeiro profissional livre. */
  profissionalId?: string | null
  inicio: Date
  nome: string
  telefone: string
  aceitaWhatsapp: boolean
}

export type ResultadoAgendamento = { ok: true; profissional?: string } | { ok: false; codigo: string; texto: string }

/** Grava o agendamento. O servidor valida horário, expediente, conflito e dados antes de aceitar. */
export async function agendar(d: DadosAgendamento): Promise<ResultadoAgendamento> {
  if (!supabase) return { ok: true }
  const { data, error } = await supabase.rpc('agendar', {
    p_slug: d.slug,
    p_servico: d.servico,
    p_inicio: d.inicio.toISOString(),
    p_nome: d.nome,
    p_telefone: d.telefone,
    p_aceita_whatsapp: d.aceitaWhatsapp,
    p_profissional: d.profissionalId || null,
  })
  if (error) return { ok: false, ...mensagemDoErro(error) }
  const linha = Array.isArray(data) ? (data[0] as { profissional_nome?: string } | undefined) : undefined
  return { ok: true, profissional: linha?.profissional_nome }
}
