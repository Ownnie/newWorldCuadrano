import { useEffect, useState } from 'react'
import { BrowserRouter, Link, Navigate, NavLink, Route, Routes, useParams } from 'react-router-dom'
import { Feedback } from './components/Feedback'
import { CaseDetailPage } from './pages/CaseDetailPage'
import { VerificationDetailPage } from './pages/VerificationDetailPage'
import { NewVerificationPage } from './pages/NewVerificationPage'
import { VerificationsPage } from './pages/VerificationsPage'

function App() {
  const [health, setHealth] = useState('consultando…')

  useEffect(() => {
    let cancelled = false

    fetch('/api/health').then(async (response) => {
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`)
      }
      return response.text()
    }).then((body) => {
      if (!cancelled) setHealth(body)
    }).catch(() => {
      if (!cancelled) setHealth('sin respuesta')
    })

    return () => {
      cancelled = true
    }
  }, [])

  const ok = health === 'OK'

  return (
    <BrowserRouter>
      <div className="min-h-screen font-sans text-ink">
        <a href="#contenido" className="skip-link">Saltar al contenido</a>
        <header className="sticky top-0 z-10 border-b border-line/80 bg-panel/90 backdrop-blur">
          <div className="mx-auto flex max-w-6xl flex-col gap-4 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <Link to="/verifications" className="flex items-center gap-3 rounded-2xl">
              <span className="grid h-11 w-11 place-items-center rounded-2xl bg-accent text-sm font-bold text-white shadow-sm">
                C
              </span>
              <span>
                <span className="block text-[11px] font-semibold uppercase tracking-[0.22em] text-accent">Cuadrano</span>
                <span className="block text-lg font-semibold tracking-tight">Revisión de cantidades</span>
              </span>
            </Link>
            <div className="flex flex-wrap items-center gap-2">
              <NavLink
                to="/verifications"
                end
                className={({ isActive }) =>
                  `rounded-full px-3 py-2 text-sm font-medium ${isActive ? 'bg-accent-soft text-accent' : 'text-stone-600 hover:bg-paper'}`
                }
              >
                Historial
              </NavLink>
              <NavLink
                to="/verifications/new"
                className={({ isActive }) =>
                  `rounded-full px-3 py-2 text-sm font-medium ${isActive ? 'bg-accent-soft text-accent' : 'text-stone-600 hover:bg-paper'}`
                }
              >
                Nueva verificación
              </NavLink>
              <span
                className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-medium ${ok ? 'bg-accent-soft text-accent' : 'bg-stone-200 text-stone-700'}`}
                role="status"
              >
                <span className={`h-2 w-2 rounded-full ${ok ? 'bg-accent' : 'bg-stone-500'}`} aria-hidden="true" />
                API: {health}
              </span>
            </div>
          </div>
        </header>
        <main id="contenido" className="mx-auto max-w-6xl px-5 py-8 sm:px-6 sm:py-10">
          <Routes>
            <Route path="/" element={<Navigate to="/verifications" replace />} />
            <Route path="/verifications" element={<VerificationsPage />} />
            <Route path="/verifications/new" element={<NewVerificationPage />} />
            <Route path="/verifications/:id" element={<VerificationDetailPage />} />
            <Route path="/cases/:id" element={<CaseRoute />} />
            <Route
              path="*"
              element={(
                <div className="space-y-4">
                  <Link to="/verifications" className="text-sm font-medium text-accent hover:underline">Volver al historial</Link>
                  <Feedback title="Página no encontrada" detail="Esa ruta no existe." />
                </div>
              )}
            />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  )
}

function CaseRoute() {
  const { id = '' } = useParams()
  return <CaseDetailPage key={id} />
}

export default App
