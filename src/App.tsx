import { createBrowserRouter, RouterProvider } from 'react-router'
import Demo from './pages/Demo'
import Previa from './pages/Previa'
import Venda from './pages/Venda'

const router = createBrowserRouter([
  { path: '/', element: <Venda /> },
  // prévia em molduras de aparelho: só no `npm run dev`, fica fora do site publicado
  ...(import.meta.env.DEV ? [{ path: '/previa', element: <Previa /> }] : []),
  { path: '/:slug', element: <Demo /> },
])

export default function App() {
  return <RouterProvider router={router} />
}
