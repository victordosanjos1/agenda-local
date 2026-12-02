import type { FichaSaude } from '../lib/ficha'

export type Servico = {
  nome: string
  duracaoMin: number
  preco?: number
  /** Uma frase do que é o tratamento, sem promessa de resultado. */
  descricao?: string
}

export type ProfissionalDoCliente = {
  nome: string
  /** Nomes dos serviços que faz. Vazio = todos. */
  servicos?: string[]
  /** Horário e dias próprios. Vazio = os do negócio. */
  expediente?: { abre: string; fecha: string }
  diasSemana?: number[]
}

export type Cliente = {
  slug: string
  nome: string
  /** Nome curto para o topo da página. Padrão: `nome`. */
  nomeCurto?: string
  categoria: string
  /** Título principal da página. Padrão: "<categoria> em <cidade>". */
  chamada?: string
  /** Um parágrafo sobre a clínica, com fatos confirmados pela dona. */
  sobre?: string
  endereco: string
  cidade: string
  /** Somente dígitos, com DDI e DDD. Ex.: 5547999999999 */
  whatsapp: string
  instagram?: string
  notaGoogle?: number
  avaliacoes?: number
  /** Link direto para avaliar no Google (Perfil da Empresa > Pedir avaliações). */
  linkAvaliacao?: string
  expediente: { abre: string; fecha: string }
  /** Dias abertos, 0 = domingo ... 6 = sábado. Padrão: segunda a sábado. */
  diasSemana?: number[]
  servicos: Servico[]
  /** Quem atende. O cliente escolhe o profissional quando há mais de um. Vazio = negócio de uma pessoa. */
  profissionais?: ProfissionalDoCliente[]
  /** Ficha de saúde da primeira consulta (clínicas e consultórios). Hoje só aparece em demonstrações: nada é enviado nem guardado. */
  fichaSaude?: FichaSaude
  /** Grava o agendamento no Supabase e esconde horários ocupados. Só com o negócio já cadastrado no banco (scripts/sincronizar-cliente.mjs). Demos de leads ficam sem isto. */
  agendaOnline?: boolean
  corPrimaria: string
  /** Caminhos em /public. `ilustrativas: true` marca que não são fotos da clínica. */
  fotos?: { topo?: string; topoPequena?: string; ambiente?: string; ambientePequena?: string; ilustrativas?: boolean }
}

// Cada cliente é um JSON nesta pasta. Novo cliente = novo arquivo, sem código novo.
const arquivos = import.meta.glob<Cliente>('./*.json', { eager: true, import: 'default' })

export const clientes: Cliente[] = Object.values(arquivos)

export function buscarCliente(slug: string): Cliente | undefined {
  return clientes.find((c) => c.slug === slug)
}
