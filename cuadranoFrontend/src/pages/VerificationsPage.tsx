import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ApiError, apiGet } from '../api'
import { Feedback } from '../components/Feedback'
import { FileChip, PageHeader, primaryButtonClass } from '../components/ui'
import { formatDate } from '../format'
import type { Verification } from '../types'

export function VerificationsPage() {
  const [items, setItems] = useState<Verification[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [reloadToken, setReloadToken] = useState(0)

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
  }, [reloadToken])

  if (loading) return <Feedback title="Cargando historial" detail="Estamos consultando las verificaciones." />
  if (error) {
    return (
      <Feedback
        title="No se pudo cargar el historial"
        detail={error}
        tone="alert"
        action={(
          <button
            type="button"
            onClick={() => {
              setLoading(true)
              setError(null)
              setReloadToken((value) => value + 1)
            }}
            className={primaryButtonClass}
          >
            Reintentar
          </button>
        )}
      />
    )
  }
  if (items.length === 0) {
    return (
      <div className="space-y-4">
        <Feedback title="Todavía no hay verificaciones" detail="Importa pedidos, entregas y facturas para crear la primera." />
        <Link to="/verifications/new" className={primaryButtonClass}>
          Nueva verificación
        </Link>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Consulta"
        title="Historial de verificaciones"
        description="Abre una verificación para revisar las diferencias entre pedidos, entregas y facturas."
        actions={(
          <Link to="/verifications/new" className={primaryButtonClass}>
            Nueva verificación
          </Link>
        )}
      />

      <p className="text-sm text-stone-600">
        {items.length === 1 ? '1 verificación guardada' : `${items.length} verificaciones guardadas`}
      </p>

      <ul className="grid gap-3">
        {items.map((item) => (
          <li key={item.id}>
            <Link
              to={`/verifications/${item.id}`}
              className="group flex flex-col gap-4 rounded-[1.75rem] border border-line bg-panel px-5 py-5 shadow-[0_18px_40px_rgba(28,25,23,0.05)] transition hover:-translate-y-0.5 hover:border-accent/30 hover:shadow-[0_20px_44px_rgba(15,92,76,0.10)] sm:flex-row sm:items-center sm:justify-between"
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
              <span className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-full bg-accent-soft px-4 py-2 text-sm font-semibold text-accent transition group-hover:bg-accent group-hover:text-white">
                Ver casos
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
