import { useEffect, useState, type CSSProperties } from 'react'
import { clientes } from '../clientes'
import './previa.css'

// Prévia em molduras de aparelho, só no `npm run dev` (rota /previa).
const aparelhos = [
  { id: 'iphone17pro', nome: 'iPhone 17 Pro', sistema: 'iOS', w: 402, h: 874, ilha: true, raio: 58 },
  { id: 'iphonese', nome: 'iPhone SE', sistema: 'iOS', w: 375, h: 667, ilha: false, raio: 18 },
  { id: 'galaxy', nome: 'Galaxy S24', sistema: 'Android', w: 360, h: 780, ilha: false, raio: 40 },
  { id: 'ipadmini', nome: 'iPad mini', sistema: 'iPadOS', w: 744, h: 1133, ilha: false, raio: 30 },
]

export default function Previa() {
  const paginas = [{ caminho: '/', nome: 'Página de venda' }, ...clientes.map((c) => ({ caminho: `/${c.slug}`, nome: c.nomeCurto ?? c.nome }))]
  const [caminho, setCaminho] = useState('/')
  const [aparelhoId, setAparelhoId] = useState('iphone17pro')
  const [deitado, setDeitado] = useState(false)
  const [recarga, setRecarga] = useState(0)
  const [altura, setAltura] = useState(() => window.innerHeight)
  const [hora, setHora] = useState(() => new Date())

  useEffect(() => {
    document.title = 'Prévia em aparelhos'
    const aoRedimensionar = () => setAltura(window.innerHeight)
    window.addEventListener('resize', aoRedimensionar)
    const t = setInterval(() => setHora(new Date()), 30_000)
    return () => { window.removeEventListener('resize', aoRedimensionar); clearInterval(t) }
  }, [])

  const ap = aparelhos.find((a) => a.id === aparelhoId) ?? aparelhos[0]
  const w = deitado ? ap.h : ap.w
  const h = deitado ? ap.w : ap.h
  const moldura = 14
  const escala = Math.min(1, (altura - 120) / (h + moldura * 2))
  const relogio = hora.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })

  return (
    <div className="previa">
      <header className="previa-barra">
        <label>
          Página
          <select value={caminho} onChange={(e) => setCaminho(e.target.value)}>
            {paginas.map((p) => <option key={p.caminho} value={p.caminho}>{p.nome} ({p.caminho})</option>)}
          </select>
        </label>
        <label>
          Aparelho
          <select value={aparelhoId} onChange={(e) => setAparelhoId(e.target.value)}>
            {aparelhos.map((a) => <option key={a.id} value={a.id}>{a.nome} · {a.w}×{a.h}</option>)}
          </select>
        </label>
        <button type="button" onClick={() => setDeitado((d) => !d)}>{deitado ? 'Em pé' : 'Deitar'}</button>
        <button type="button" onClick={() => setRecarga((r) => r + 1)}>Recarregar</button>
        <a href={caminho} target="_blank" rel="noreferrer">Abrir em tela cheia</a>
        <span className="previa-info">{ap.nome} · {ap.sistema} · {w}×{h} · {Math.round(escala * 100)}%</span>
      </header>

      <main className="previa-palco">
        <div className="previa-escala" style={{ width: (w + moldura * 2) * escala, height: (h + moldura * 2) * escala }}>
          <div
            className="aparelho"
            data-ilha={ap.ilha && !deitado}
            style={{ '--w': `${w}px`, '--h': `${h}px`, '--raio': `${ap.raio}px`, '--moldura': `${moldura}px`, transform: `scale(${escala})` } as CSSProperties}
          >
            <div className="ap-tela">
              {ap.ilha && !deitado && (
                <div className="status" aria-hidden="true">
                  <span>{relogio}</span>
                  <span className="ilha" />
                  <span className="icones">●●● 100%</span>
                </div>
              )}
              <iframe key={`${caminho}-${recarga}-${ap.id}-${deitado}`} src={caminho} title={`Prévia de ${caminho} no ${ap.nome}`}
                // celular não mostra barra de rolagem fixa como o Windows
                onLoad={(e) => { const d = e.currentTarget.contentDocument; if (d) d.documentElement.style.scrollbarWidth = 'none' }} />
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
