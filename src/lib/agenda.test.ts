import { describe, expect, it } from 'vitest'
import {
  corDeTexto,
  formatarTelefone,
  horariosDoDia,
  mensagemAgendamento,
  proximosDiasAbertos,
  rotuloDia,
  situacaoAgora,
  telefoneValido,
} from './agenda'

// segunda-feira, 30/11/2026, 10:20
const segunda = new Date(2026, 10, 30, 10, 20)
const semDomingo = [1, 2, 3, 4, 5, 6]

describe('horariosDoDia', () => {
  it('hoje esconde horários que já começaram', () => {
    expect(horariosDoDia('09:00', '13:00', 60, segunda, segunda)).toEqual(['11:00', '12:00'])
  })
  it('outro dia mostra todos', () => {
    const terca = new Date(2026, 11, 1)
    expect(horariosDoDia('09:00', '12:00', 60, terca, segunda)).toEqual(['09:00', '10:00', '11:00'])
  })
})

describe('proximosDiasAbertos', () => {
  it('pula o domingo', () => {
    const dias = proximosDiasAbertos(7, semDomingo, segunda).map((d) => d.getDay())
    expect(dias).toEqual([1, 2, 3, 4, 5, 6, 1])
  })
  it('sem dias de funcionamento devolve vazio', () => {
    expect(proximosDiasAbertos(3, [], segunda)).toEqual([])
  })
})

describe('rotuloDia', () => {
  it('usa Hoje, Amanhã e dia da semana', () => {
    expect(rotuloDia(segunda, segunda)).toBe('Hoje')
    expect(rotuloDia(new Date(2026, 11, 1), segunda)).toBe('Amanhã')
    expect(rotuloDia(new Date(2026, 11, 2), segunda)).toBe('Qua 02/12')
  })
})

describe('situacaoAgora', () => {
  const exp = { abre: '09:00', fecha: '18:00' }
  it('aberto dentro do expediente', () => {
    expect(situacaoAgora(exp, semDomingo, segunda)).toEqual({ aberto: true, texto: 'Aberto agora · até 18h' })
  })
  it('antes de abrir', () => {
    expect(situacaoAgora(exp, semDomingo, new Date(2026, 10, 30, 7, 0)).texto).toBe('Fechado · abre hoje às 9h')
  })
  it('depois de fechar', () => {
    expect(situacaoAgora(exp, semDomingo, new Date(2026, 10, 30, 19, 0)).texto).toBe('Fechado · abre amanhã às 9h')
  })
  it('sábado à noite pula o domingo', () => {
    expect(situacaoAgora(exp, semDomingo, new Date(2026, 11, 5, 20, 0)).texto).toBe('Fechado · abre seg às 9h')
  })
})

describe('corDeTexto', () => {
  it('branco sobre cor escura, escuro sobre cor clara', () => {
    expect(corDeTexto('#8a5a44')).toBe('#ffffff')
    expect(corDeTexto('#f5d6c6')).toBe('#1c1714')
  })
})

describe('telefone', () => {
  it('valida celular e fixo com DDD', () => {
    expect(telefoneValido('(47) 99999-1234')).toBe(true)
    expect(telefoneValido('5547999991234')).toBe(true)
    expect(telefoneValido('4734221234')).toBe(true)
    expect(telefoneValido('99999-1234')).toBe(false)
  })
  it('formata enquanto digita', () => {
    expect(formatarTelefone('4799999123')).toBe('(47) 9999-9123')
    expect(formatarTelefone('47999991234')).toBe('(47) 99999-1234')
  })
})

describe('mensagemAgendamento', () => {
  it('inclui aceite só quando marcado', () => {
    const base = { nome: 'Ana', telefone: '(47) 99999-1234', servico: 'Limpeza de pele', dia: 'Amanhã', hora: '10:00' }
    expect(mensagemAgendamento({ ...base, aceitaWhatsapp: false })).not.toContain('Aceito')
    expect(mensagemAgendamento({ ...base, aceitaWhatsapp: true })).toContain('Aceito receber lembrete')
    expect(mensagemAgendamento({ ...base, dia: 'Qua 02/12', aceitaWhatsapp: false })).toContain('na Qua 02/12')
  })
})
