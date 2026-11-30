import { createBrowserRouter, Link, RouterProvider } from 'react-router'
import { clientes } from './clientes'
import Demo from './pages/Demo'

function Inicio() {
  return (
    <main className="pagina">
      <h1>Demonstrações</h1>
      <ul>
        {clientes.map((c) => (
          <li key={c.slug}><Link to={`/${c.slug}`}>{c.nome}</Link></li>
        ))}
      </ul>
    </main>
  )
}

const router = createBrowserRouter([
  { path: '/', element: <Inicio /> },
  { path: '/:slug', element: <Demo /> },
])

export default function App() {
  return <RouterProvider router={router} />
}
