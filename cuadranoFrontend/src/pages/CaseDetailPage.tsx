import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ApiError, apiGet } from '../api'
import { Feedback } from '../components/Feedback'
import { StatusBadge } from '../components/StatusBadge'
import { formatDate, formatQuantity } from '../format'
import type { CaseDetail } from '../types'

const actionLabel = {
  CREATED: 'Creado',
  CLOSED: 'Cerrado',
  REOPENED: 'Reabierto',
}

export function CaseDetailPage() {
  const { id = '' } = useParams()
  const [item, setItem] = useState<CaseDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [missing, setMissing] = useState(false)

  useEffect(() => {
    let cancelled = false

    apiGet<CaseDetail>(`/api/cases/${id}`)
      .then((data) => {
        if (!cancelled) setItem(data)
      })
      .catch((reason: unknown) => {
        if (cancelled) return
        if (reason instanceof ApiError && reason.status === 404) {
          setMissing(true)
          return
        }
        setError(reason instanceof ApiError ? reason.message : 'No se pudo cargar el caso.')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [id])

  if (loading) return <Feedback title="Cargando caso" detail="Estamos consultando la diferencia y su historial." />
  if (missing) {
    return (
      <div className="space-y-4">
        <Link to="/verifications" className="text-sm font-medium text-accent hover:underline">Volver al historial</Link>
        <Feedback title="Caso no encontrado" detail="Ese identificador no existe." />
      </div>
    )
  }
  if (error) return <Feedback title="No se pudo cargar el caso" detail={error} />
  if (!item) return <Feedback title="Caso no encontrado" />

  return (
    <div className="space-y-6">
      <div>
        <Link to={`/verifications/${item.verificaciones_id}`} className="text-sm font-medium text-accent hover:underline">Volver a la bandeja</Link>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <h2 className="text-3xl font-semibold tracking-tight">{item.pedido_id}</h2>
          <StatusBadge status={item.estado} />
        </div>
        <p className="mt-2 text-sm text-stone-600">{item.producto_id} · {item.motivo}</p>
      </div>

      <section className="grid gap-3 md:grid-cols-3">
        <QuantityCard label="Pedido" value={item.cantidad_pedida} />
        <QuantityCard label="Entregado" value={item.cantidad_entregada} baseline={item.cantidad_pedida} />
        <QuantityCard label="Facturado" value={item.cantidad_facturada} baseline={item.cantidad_pedida} />
      </section>

      <section className="rounded-3xl border border-line bg-panel p-6 shadow-[0_10px_30px_rgba(28,25,23,0.05)]">
        <h3 className="text-lg font-semibold tracking-tight">Historial</h3>
        {item.eventos.length === 0 ? (
          <p className="mt-3 text-sm text-stone-600">Este caso todavía no tiene eventos.</p>
        ) : (
          <ol className="mt-5 space-y-5">
            {item.eventos.map((event, index) => (
              <li key={event.id} className="relative pl-8">
                {index < item.eventos.length - 1 ? (
                  <span className="absolute top-5 left-[7px] h-[calc(100%+0.75rem)] w-px bg-line" />
                ) : null}
                <span className="absolute top-1.5 left-0 h-3.5 w-3.5 rounded-full border-2 border-accent bg-panel" />
                <p className="font-semibold">{actionLabel[event.accion]}</p>
                <p className="mt-1 text-sm text-stone-600">{formatDate(event.creado_en)} · {event.responsable}</p>
                {event.explicacion ? (
                  <p className="mt-2 rounded-2xl bg-paper px-3 py-2 text-sm leading-6">{event.explicacion}</p>
                ) : null}
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  )
}

function QuantityCard({
  label,
  value,
  baseline,
}: {
  label: string
  value: number | null
  baseline?: number | null
}) {
  const missing = value === null
  const differs = baseline !== undefined && value !== baseline

  return (
    <article className={`rounded-3xl border p-5 shadow-[0_10px_30px_rgba(28,25,23,0.05)] ${
      missing || differs ? 'border-warn/20 bg-warn-soft/60' : 'border-line bg-panel'
    }`}>
      <p className="text-sm text-stone-600">{label}</p>
      <p className={`mt-2 text-3xl font-semibold tracking-tight ${missing ? 'text-warn' : ''}`}>{formatQuantity(value)}</p>
      {missing ? <p className="mt-2 text-xs font-medium text-warn">Fuente ausente</p> : null}
      {!missing && differs ? <p className="mt-2 text-xs font-medium text-warn">Distinta al pedido</p> : null}
    </article>
  )
}
