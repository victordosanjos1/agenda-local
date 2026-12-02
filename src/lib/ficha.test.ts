import { describe, expect, it } from 'vitest'
import { validarFicha, type FichaSaude } from './ficha'

const ficha: FichaSaude = {
  consentimento: 'Autorizo.',
  perguntas: [
    { id: 'alergia', texto: 'Tem alergia?', tipo: 'simnao', detalhe: 'A quê?' },
    { id: 'pressao', texto: 'Tem pressão alta?', tipo: 'simnao' },
    { id: 'queixa', texto: 'Alguma queixa hoje?', tipo: 'texto' },
  ],
}

describe('validarFicha', () => {
  it('aceita tudo respondido com consentimento', () => {
    const r = validarFicha(ficha, { alergia: { sim: false }, pressao: { sim: false } }, true)
    expect(r).toEqual({ ok: true, faltando: [], semConsentimento: false })
  })

  it('aponta pergunta sem resposta', () => {
    const r = validarFicha(ficha, { alergia: { sim: false } }, true)
    expect(r.ok).toBe(false)
    expect(r.faltando).toEqual(['pressao'])
  })

  it('"Sim" com detalhe pedido exige o detalhe', () => {
    expect(validarFicha(ficha, { alergia: { sim: true }, pressao: { sim: false } }, true).faltando).toEqual(['alergia'])
    expect(validarFicha(ficha, { alergia: { sim: true, detalhe: '  ' }, pressao: { sim: false } }, true).faltando).toEqual(['alergia'])
    expect(validarFicha(ficha, { alergia: { sim: true, detalhe: 'Dipirona' }, pressao: { sim: false } }, true).ok).toBe(true)
  })

  it('sem consentimento não passa, mesmo com tudo respondido', () => {
    const r = validarFicha(ficha, { alergia: { sim: false }, pressao: { sim: false } }, false)
    expect(r.ok).toBe(false)
    expect(r.semConsentimento).toBe(true)
  })

  it('pergunta de texto é opcional', () => {
    expect(validarFicha(ficha, { alergia: { sim: false }, pressao: { sim: false } }, true).faltando).not.toContain('queixa')
  })
})
