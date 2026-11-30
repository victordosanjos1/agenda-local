export type Servico = {
  nome: string
  duracaoMin: number
  preco?: number
}

export type Cliente = {
  slug: string
  nome: string
  categoria: string
  endereco: string
  /** Somente dígitos, com DDI e DDD. Ex.: 5547999999999 */
  whatsapp: string
  notaGoogle?: number
  avaliacoes?: number
  /** Link direto para avaliar no Google (Perfil da Empresa > Pedir avaliações). */
  linkAvaliacao?: string
  expediente: { abre: string; fecha: string }
  servicos: Servico[]
  corPrimaria: string
}

// Cada cliente é um JSON nesta pasta. Novo cliente = novo arquivo, sem código novo.
const arquivos = import.meta.glob<Cliente>('./*.json', { eager: true, import: 'default' })

export const clientes: Cliente[] = Object.values(arquivos)

export function buscarCliente(slug: string): Cliente | undefined {
  return clientes.find((c) => c.slug === slug)
}
