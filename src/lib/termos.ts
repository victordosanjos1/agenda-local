// Clínica fala "tratamento"; barbearia e salão falam "serviço".
const SAUDE = /cl[ií]nica|consult[óo]rio|odonto|est[ée]tica|fisio|harmoniza|nutri|psico/i

export function termoServico(categoria: string): { um: string; varios: string } {
  return SAUDE.test(categoria) ? { um: 'Tratamento', varios: 'Tratamentos' } : { um: 'Serviço', varios: 'Serviços' }
}
