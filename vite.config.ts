import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const numero = env.VITE_WHATSAPP_VENDA ?? ''
  if (mode === 'production' && !/^55\d{10,11}$/.test(numero)) {
    const aviso = 'VITE_WHATSAPP_VENDA ausente ou inválido (só dígitos, com 55 e DDD). Os botões da página de venda iriam para um número de exemplo.'
    // No deploy (Vercel, Netlify, CI) o build falha para nenhum pedido se perder; no computador só avisa.
    if (process.env.VERCEL || process.env.NETLIFY || process.env.CI) throw new Error(aviso)
    console.warn(`\n⚠ ${aviso}\n`)
  }
  return { plugins: [react()] }
})
