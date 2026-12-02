import { describe, expect, it } from 'vitest'
import { chaveDoDia, instanteDoHorario, mensagemDoErro, semConflito } from './agendamentos'

// terça, 2 de dezembro de 2025
const dia = new Date(2025, 11, 2)

describe('instanteDoHorario', () => {
  it('usa a hora de Brasília (-03:00)', () => {
    expect(instanteDoHorario(dia, '10:00').toISOString()).toBe('2025-12-02T13:00:00.000Z')
  })
})

describe('chaveDoDia', () => {
  it('usa o dia local, com zeros à esquerda', () => {
    expect(chaveDoDia(new Date(2026, 0, 5, 23, 30))).toBe('2026-01-05')
  })
})

describe('semConflito', () => {
  const horarios = ['09:00', '10:00', '11:00', '12:00']
  const ocupado = (ini: string, fim: string) => ({
    inicio: instanteDoHorario(dia, ini).toISOString(),
    fim: instanteDoHorario(dia, fim).toISOString(),
  })

  it('sem nada ocupado devolve tudo', () => {
    expect(semConflito(horarios, dia, 60, [])).toEqual(horarios)
  })

  it('tira o horário exatamente ocupado', () => {
    expect(semConflito(horarios, dia, 60, [ocupado('10:00', '11:00')])).toEqual(['09:00', '11:00', '12:00'])
  })

  it('tira horários que sobrepõem um atendimento mais longo', () => {
    // atendimento de 10:00 às 11:30: o de 11:00 (60 min) bate; o de 09:00 termina às 10:00 e não bate
    expect(semConflito(horarios, dia, 60, [ocupado('10:00', '11:30')])).toEqual(['09:00', '12:00'])
  })

  it('um serviço longo não pode invadir o horário seguinte já ocupado', () => {
    // serviço de 90 min às 09:00 invadiria o atendimento das 10:00
    expect(semConflito(['09:00', '11:30'], dia, 90, [ocupado('10:00', '11:00')])).toEqual(['11:30'])
  })

  it('horário que apenas encosta no fim do outro continua livre', () => {
    expect(semConflito(['11:00'], dia, 60, [ocupado('10:00', '11:00')])).toEqual(['11:00'])
  })
})

describe('mensagemDoErro', () => {
  it('traduz o erro do servidor para uma frase', () => {
    expect(mensagemDoErro({ message: 'horario_ocupado' })).toMatchObject({ codigo: 'horario_ocupado' })
    expect(mensagemDoErro({ message: 'horario_ocupado' }).texto).toMatch(/ocupado/)
  })

  it('erro desconhecido vira mensagem genérica, sem vazar detalhe técnico', () => {
    const r = mensagemDoErro({ message: 'connection refused at 10.0.0.1' })
    expect(r.codigo).toBe('desconhecido')
    expect(r.texto).not.toMatch(/10\.0\.0\.1/)
  })

  it('aceita valor que não é objeto', () => {
    expect(mensagemDoErro(null).codigo).toBe('desconhecido')
  })
})
