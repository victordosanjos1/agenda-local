/** Ficha de saúde de clínicas e consultórios: o que perguntar e como conferir as respostas. */
export type PerguntaFicha = {
  id: string
  texto: string
  /** `simnao` exige resposta; `texto` é livre e opcional. */
  tipo: 'simnao' | 'texto'
  /** Quando existe, a resposta "Sim" pede este detalhe (ex.: "Qual?"). */
  detalhe?: string
}

export type FichaSaude = {
  titulo?: string
  /** Frase curta dizendo para que serve a ficha. */
  aviso?: string
  /** Texto do consentimento que o paciente marca. */
  consentimento: string
  perguntas: PerguntaFicha[]
}

export type RespostaFicha = { sim?: boolean; detalhe?: string }
export type RespostasFicha = Record<string, RespostaFicha | undefined>

export type ResultadoFicha = {
  ok: boolean
  /** ids das perguntas sem resposta ou sem o detalhe pedido */
  faltando: string[]
  semConsentimento: boolean
}

/** Confere a ficha preenchida: todas as perguntas sim/não respondidas, detalhe quando pedido e consentimento marcado. */
export function validarFicha(ficha: FichaSaude, respostas: RespostasFicha, consentiu: boolean): ResultadoFicha {
  const faltando = ficha.perguntas
    .filter((p) => {
      const r = respostas[p.id]
      if (p.tipo !== 'simnao') return false
      if (r?.sim === undefined) return true
      return r.sim && !!p.detalhe && !(r.detalhe ?? '').trim()
    })
    .map((p) => p.id)
  return { ok: faltando.length === 0 && consentiu, faltando, semConsentimento: !consentiu }
}
