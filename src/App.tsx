import { createBrowserRouter, RouterProvider } from 'react-router'
import Demo from './pages/Demo'
import Venda from './pages/Venda'

const router = createBrowserRouter([
  { path: '/', element: <Venda /> },
  { path: '/:slug', element: <Demo /> },
])

export default function App() {
  return <RouterProvider router={router} />
}
