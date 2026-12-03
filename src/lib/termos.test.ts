import { describe, expect, it } from 'vitest'
import { termoServico } from './termos'

describe('termoServico', () => {
  it('usa tratamento para saúde e estética', () => {
    expect(termoServico('Clínica odontológica').um).toBe('Tratamento')
    expect(termoServico('Clínica de estética').varios).toBe('Tratamentos')
  })
  it('usa serviço para barbearia e salão', () => {
    expect(termoServico('Barbearia').um).toBe('Serviço')
    expect(termoServico('Salão de beleza').varios).toBe('Serviços')
  })
})
