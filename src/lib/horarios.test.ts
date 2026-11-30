import { describe, expect, it } from 'vitest'
import { gerarHorarios } from './horarios'

describe('gerarHorarios', () => {
  it('gera horários dentro do expediente', () => {
    expect(gerarHorarios('09:00', '11:00', 30)).toEqual(['09:00', '09:30', '10:00', '10:30'])
  })

  it('não passa do fechamento', () => {
    expect(gerarHorarios('09:00', '10:15', 30)).toEqual(['09:00', '09:30'])
  })

  it('remove horários ocupados', () => {
    expect(gerarHorarios('09:00', '10:30', 30, ['09:30'])).toEqual(['09:00', '10:00'])
  })

  it('rejeita entrada inválida', () => {
    expect(() => gerarHorarios('9h', '18:00', 30)).toThrow()
    expect(() => gerarHorarios('09:00', '18:00', 0)).toThrow()
  })
})
