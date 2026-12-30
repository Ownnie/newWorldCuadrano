import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ApiError, apiGet } from '../api'
import { Feedback } from '../components/Feedback'
import { formatDate } from '../format'
import type { Verification } from '../types'

export function VerificationsPage() {
  const [items, setItems] = useState<Verification[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false

    apiGet<Verification[]>('/api/verifications')
      .then((data) => {
        if (!cancelled) setItems(data)
      })
      .catch((reason: unknown) => {
        if (!cancelled) {
          setError(reason instanceof ApiError ? reason.message : 'No se pudo cargar el historial.')
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [])

  if (loading) return <Feedback title="Cargando historial" detail="Estamos consultando las verificaciones." />
  if (error) return <Feedback title="No se pudo cargar el historial" detail={error} />
  if (items.length === 0) {
    return (
      <div className="space-y-4">
        <Feedback title="Todavía no hay verificaciones" detail="Importa pedidos, entregas y facturas para crear la primera." />
        <Link
          to="/verifications/new"
          className="inline-flex rounded-full bg-accent px-4 py-2.5 text-sm font-semibold text-white"
        >
          Nueva verificación
        </Link>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-accent">Consulta</p>
          <h2 className="mt-1 text-3xl font-semibold tracking-tight">Historial de verificaciones</h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-stone-600">
            Abre una verificación para revisar las diferencias entre pedidos, entregas y facturas.
          </p>
        </div>
        <Link
          to="/verifications/new"
          className="rounded-full bg-accent px-4 py-2.5 text-sm font-semibold text-white"
        >
          Nueva verificación
        </Link>
      </div>

      <ul className="grid gap-3">
        {items.map((item) => (
          <li key={item.id}>
            <Link
              to={`/verifications/${item.id}`}
              className="group flex items-center justify-between gap-4 rounded-3xl border border-line bg-panel px-5 py-5 shadow-[0_10px_30px_rgba(28,25,23,0.05)] transition hover:-translate-y-0.5 hover:border-accent/30 hover:shadow-[0_16px_36px_rgba(15,92,76,0.10)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              <div className="min-w-0">
                <p className="text-lg font-semibold tracking-tight">{item.nombre}</p>
                <p className="mt-1 text-sm text-stone-600">{formatDate(item.creada_en)}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <FileChip label="Pedidos" name={item.archivo_pedidos} />
                  <FileChip label="Entregas" name={item.archivo_entregas} />
                  <FileChip label="Facturas" name={item.archivo_facturas} />
                </div>
              </div>
              <span className="shrink-0 rounded-full bg-accent-soft px-3 py-1.5 text-sm font-semibold text-accent transition group-hover:bg-accent group-hover:text-white">
                Ver casos
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}

function FileChip({ label, name }: { label: string; name: string }) {
  return (
    <span className="rounded-full border border-line bg-paper px-2.5 py-1 text-xs text-stone-600">
      <span className="font-medium text-ink">{label}</span>
      {' · '}
      {name}
    </span>
  )
}
