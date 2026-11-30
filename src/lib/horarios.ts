/** Converte "HH:MM" em minutos desde 00:00. */
function paraMinutos(hhmm: string): number {
  const m = /^(\d{2}):(\d{2})$/.exec(hhmm)
  if (!m) throw new Error(`Horário inválido: "${hhmm}" (use HH:MM)`)
  const [h, min] = [Number(m[1]), Number(m[2])]
  if (h > 23 || min > 59) throw new Error(`Horário inválido: "${hhmm}"`)
  return h * 60 + min
}

function paraHHMM(minutos: number): string {
  const h = String(Math.floor(minutos / 60)).padStart(2, '0')
  const m = String(minutos % 60).padStart(2, '0')
  return `${h}:${m}`
}

/**
 * Gera os horários de início possíveis entre `abre` e `fecha` para um serviço
 * de `duracaoMin` minutos. O último horário termina no máximo em `fecha`.
 * `ocupados` remove horários já agendados.
 */
export function gerarHorarios(
  abre: string,
  fecha: string,
  duracaoMin: number,
  ocupados: string[] = [],
): string[] {
  if (!Number.isInteger(duracaoMin) || duracaoMin <= 0) {
    throw new Error('duracaoMin deve ser um inteiro positivo')
  }
  const inicio = paraMinutos(abre)
  const fim = paraMinutos(fecha)
  const livres: string[] = []
  for (let t = inicio; t + duracaoMin <= fim; t += duracaoMin) {
    const hhmm = paraHHMM(t)
    if (!ocupados.includes(hhmm)) livres.push(hhmm)
  }
  return livres
}
