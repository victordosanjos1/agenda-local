import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const chave = import.meta.env.VITE_SUPABASE_ANON_KEY

/**
 * Cliente do Supabase com a chave pública (anon). Sem as duas variáveis, fica `null` e o site
 * funciona como antes: o pedido segue só pelo WhatsApp, sem gravar agendamento.
 * A chave service_role nunca entra aqui nem em nenhum arquivo do front-end.
 */
export const supabase: SupabaseClient | null = url && chave ? createClient(url, chave) : null
