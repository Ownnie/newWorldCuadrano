import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { ApiError, apiGet, apiPost } from '../api'
import { Feedback } from '../components/Feedback'
import { StatusBadge } from '../components/StatusBadge'
import { PageHeader, Panel, fieldClass, primaryButtonClass } from '../components/ui'
import { formatDate, formatQuantity, responsibleLabel } from '../format'
import { isDemoFailureEnabled, optimisticCase } from '../optimistic-case'
import { parseCloseCase } from '../parse-close-case'
import { parseReopenCase } from '../parse-reopen-case'
import type { CaseDetail } from '../types'

const actionLabel = {
  CREATED: 'Creado',
  CLOSED: 'Cerrado',
  REOPENED: 'Reabierto',
}

export function CaseDetailPage() {
  const { id = '' } = useParams()
  const location = useLocation()
  const pendingRef = useRef(false)
  const [item, setItem] = useState<CaseDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [missing, setMissing] = useState(false)
  const [explanation, setExplanation] = useState('')
  const [actionError, setActionError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [reloadToken, setReloadToken] = useState(0)
  const [demoFail, setDemoFail] = useState(() =>
    isDemoFailureEnabled(location.search, import.meta.env.DEV),
  )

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
  }, [id, reloadToken])

  async function refreshCase() {
    const data = await apiGet<CaseDetail>(`/api/cases/${id}`)
    setItem(data)
  }

  async function submitAction(kind: 'close' | 'reopen') {
    if (!item || pendingRef.current) return

    const previous = item
    setActionError(null)

    try {
      const payload = kind === 'close'
        ? parseCloseCase({ explanation, version: item.version })
        : parseReopenCase({
            version: item.version,
            ...(explanation.trim() ? { explanation } : {}),
          })

      pendingRef.current = true
      setSubmitting(true)
      setItem(optimisticCase(item, kind))

      if (demoFail) {
        await new Promise((resolve) => {
          window.setTimeout(resolve, 800)
        })
        throw new Error('Fallo de demostración.')
      }

      const updated = await apiPost<CaseDetail>(`/api/cases/${id}/${kind}`, payload)
      setItem(updated)
      setExplanation('')
    } catch (reason: unknown) {
      setItem(previous)
      if (reason instanceof ApiError && reason.status === 409) {
        try {
          await refreshCase()
        } catch {
          // Keep the conflict message even if the refresh fails.
        }
      }
      setActionError(reason instanceof Error ? reason.message : 'No se pudo completar la acción.')
    } finally {
      pendingRef.current = false
      setSubmitting(false)
    }
  }

  if (loading) return <Feedback title="Cargando caso" detail="Estamos consultando la diferencia y su historial." />
  if (missing) {
    return (
      <div className="space-y-4">
        <Link to="/verifications" className="text-sm font-medium text-accent hover:underline">Volver al historial</Link>
        <Feedback title="Caso no encontrado" detail="Ese identificador no existe." />
      </div>
    )
  }
  if (error) {
    return (
      <Feedback
        title="No se pudo cargar el caso"
        detail={error}
        tone="alert"
        action={(
          <button
            type="button"
            onClick={() => {
              setLoading(true)
              setError(null)
              setMissing(false)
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
  if (!item) return <Feedback title="Caso no encontrado" />

  const open = item.estado === 'OPEN'

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Caso"
        title={item.pedido_id}
        description={`${item.producto_id} · ${item.motivo}`}
        backTo={`/verifications/${item.verificaciones_id}`}
        backLabel="Volver a la bandeja"
        actions={<StatusBadge status={item.estado} />}
      />

      <section className="grid gap-3 md:grid-cols-3">
        <QuantityCard label="Pedido" value={item.cantidad_pedida} />
        <QuantityCard label="Entregado" value={item.cantidad_entregada} baseline={item.cantidad_pedida} />
        <QuantityCard label="Facturado" value={item.cantidad_facturada} baseline={item.cantidad_pedida} />
      </section>

      <div className="grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
        <Panel className="p-6">
          <h2 className="text-lg font-semibold tracking-tight">{open ? 'Cerrar caso' : 'Reabrir caso'}</h2>
          <p className="mt-2 text-sm leading-6 text-stone-600">
            Esta acción se registra como operador de demostración. No hay inicio de sesión ni identidad verificada.
          </p>
          {import.meta.env.DEV ? (
            <label className="mt-4 flex min-h-11 items-start gap-2 rounded-2xl bg-paper px-3 py-3 text-sm text-stone-700">
              <input
                type="checkbox"
                checked={demoFail}
                onChange={(event) => setDemoFail(event.target.checked)}
                className="mt-1"
              />
              <span>Simular fallo al guardar (solo desarrollo)</span>
            </label>
          ) : null}
          <form
            className="mt-4 space-y-3"
            onSubmit={(event) => {
              event.preventDefault()
              void submitAction(open ? 'close' : 'reopen')
            }}
          >
            <label className="block text-sm" htmlFor="explicacion">
              <span className="mb-1.5 block font-medium">
                {open ? 'Explicación' : 'Explicación (opcional)'}
              </span>
              <textarea
                id="explicacion"
                value={explanation}
                onChange={(event) => setExplanation(event.target.value)}
                rows={4}
                disabled={submitting}
                aria-invalid={actionError ? true : undefined}
                aria-describedby={actionError ? 'accion-error' : undefined}
                className={fieldClass.replace('mt-2 ', '')}
                placeholder={open ? 'Describe por qué se cierra este caso' : 'Si quieres, deja una nota de la reapertura'}
              />
            </label>
            {actionError ? (
              <p id="accion-error" className="text-sm font-medium text-warn" role="alert">
                {actionError}
              </p>
            ) : null}
            <button type="submit" disabled={submitting} className={primaryButtonClass}>
              {submitting ? 'Guardando…' : open ? 'Cerrar caso' : 'Reabrir caso'}
            </button>
          </form>
        </Panel>

        <Panel className="p-6">
          <h2 className="text-lg font-semibold tracking-tight">Historial</h2>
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
                  <p className="mt-1 text-sm text-stone-600">{formatDate(event.creado_en)} · {responsibleLabel(event.responsable)}</p>
                  {event.explicacion ? (
                    <p className="mt-2 rounded-2xl bg-paper px-3 py-2 text-sm leading-6">{event.explicacion}</p>
                  ) : null}
                </li>
              ))}
            </ol>
          )}
        </Panel>
      </div>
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
    <article className={`rounded-[1.75rem] border p-5 shadow-[0_18px_40px_rgba(28,25,23,0.05)] ${
      missing || differs ? 'border-warn/20 bg-warn-soft/60' : 'border-line bg-panel'
    }`}>
      <p className="text-sm text-stone-600">{label}</p>
      <p className={`mt-2 text-4xl font-semibold tracking-tight tabular-nums ${missing ? 'text-warn' : ''}`}>{formatQuantity(value)}</p>
      {missing ? <p className="mt-2 text-xs font-medium text-warn">Fuente ausente</p> : null}
      {!missing && differs ? <p className="mt-2 text-xs font-medium text-warn">Distinta al pedido</p> : null}
      {!missing && !differs ? <p className="mt-2 text-xs font-medium text-accent">Coincide con el pedido</p> : null}
    </article>
  )
}
