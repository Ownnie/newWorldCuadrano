import { useEffect, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { ApiError, apiGet } from '../api'
import { Feedback } from '../components/Feedback'
import { StatusBadge } from '../components/StatusBadge'
import { FileChip, PageHeader, Panel, fieldClass, primaryButtonClass, secondaryButtonClass } from '../components/ui'
import { formatQuantity } from '../format'
import { SEARCH_DEBOUNCE_MS, createRequestGate } from '../search-request'
import type { CaseItem, CaseListResponse, Verification } from '../types'

export function VerificationDetailPage() {
  const { id = '' } = useParams()
  const [params, setParams] = useSearchParams()
  const search = params.get('search') ?? ''
  const status = params.get('status') ?? ''
  const page = params.get('page') ?? '1'
  const [draftSearch, setDraftSearch] = useState(search)
  const [seenSearch, setSeenSearch] = useState(search)
  const [reloadToken, setReloadToken] = useState(0)

  if (search !== seenSearch) {
    setSeenSearch(search)
    setDraftSearch(search)
  }

  const requestKey = `${id}|${search}|${status}|${page}|${reloadToken}`
  const [result, setResult] = useState<{
    key: string
    verification: Verification | null
    cases: CaseListResponse | null
    error: string | null
    missing: boolean
  } | null>(null)

  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (draftSearch === search) return
      const nextParams = new URLSearchParams()
      if (draftSearch) nextParams.set('search', draftSearch)
      if (status) nextParams.set('status', status)
      setParams(nextParams)
    }, SEARCH_DEBOUNCE_MS)

    return () => window.clearTimeout(timer)
  }, [draftSearch, search, setParams, status])

  useEffect(() => {
    const gate = createRequestGate()
    const requestId = gate.next()
    const controller = new AbortController()
    const query = new URLSearchParams()
    if (search) query.set('search', search)
    if (status) query.set('status', status)
    query.set('page', page)

    Promise.all([
      apiGet<Verification>(`/api/verifications/${id}`, controller.signal),
      apiGet<CaseListResponse>(`/api/verifications/${id}/cases?${query.toString()}`, controller.signal),
    ])
      .then(([detail, list]) => {
        if (!gate.isLatest(requestId)) return
        setResult({ key: requestKey, verification: detail, cases: list, error: null, missing: false })
      })
      .catch((reason: unknown) => {
        if (!gate.isLatest(requestId) || controller.signal.aborted) return
        if (reason instanceof ApiError && reason.status === 404) {
          setResult({ key: requestKey, verification: null, cases: null, error: null, missing: true })
          return
        }
        setResult({
          key: requestKey,
          verification: null,
          cases: null,
          error: reason instanceof ApiError ? reason.message : 'No se pudo cargar la bandeja.',
          missing: false,
        })
      })

    return () => {
      controller.abort()
      gate.next()
    }
  }, [id, page, requestKey, search, status])

  const loading = result?.key !== requestKey
  const verification = result?.verification ?? null
  const cases = result?.cases ?? null
  const error = loading ? null : result?.error ?? null
  const missing = loading ? false : result?.missing ?? false

  function updateFilters(next: { search?: string; status?: string; page?: string }) {
    const nextParams = new URLSearchParams()
    const nextSearch = next.search ?? search
    const nextStatus = next.status ?? status
    const nextPage = next.page ?? '1'
    if (nextSearch) nextParams.set('search', nextSearch)
    if (nextStatus) nextParams.set('status', nextStatus)
    if (nextPage !== '1') nextParams.set('page', nextPage)
    setParams(nextParams)
  }

  if (missing) {
    return (
      <div className="space-y-4">
        <Link to="/verifications" className="text-sm font-medium text-accent hover:underline">Volver al historial</Link>
        <Feedback title="Verificación no encontrada" detail="Ese identificador no existe." />
      </div>
    )
  }

  if (error && !verification) {
    return (
      <Feedback
        title="No se pudo cargar la bandeja"
        detail={error}
        tone="alert"
        action={(
          <button
            type="button"
            onClick={() => {
              setResult(null)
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

  if (!verification || !cases) {
    return <Feedback title="Cargando bandeja" detail="Estamos consultando los casos de esta verificación." />
  }

  const totalPages = Math.max(1, Math.ceil(cases.total / cases.pageSize))

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Bandeja"
        title={verification.nombre}
        backTo="/verifications"
        backLabel="Volver al historial"
      />
      <div className="flex flex-wrap gap-2">
        <FileChip label="Pedidos" name={verification.archivo_pedidos} />
        <FileChip label="Entregas" name={verification.archivo_entregas} />
        <FileChip label="Facturas" name={verification.archivo_facturas} />
      </div>

      <Panel className="p-4">
        <form className="grid gap-4 md:grid-cols-[1fr_200px]" onSubmit={(event) => event.preventDefault()}>
          <label className="text-sm" htmlFor="buscar-pedido">
            <span className="mb-1.5 block font-medium">Buscar pedido</span>
            <input
              id="buscar-pedido"
              value={draftSearch}
              onChange={(event) => setDraftSearch(event.target.value)}
              placeholder="PED"
              autoComplete="off"
              className={fieldClass.replace('mt-2 ', '')}
            />
          </label>
          <label className="text-sm" htmlFor="filtro-estado">
            <span className="mb-1.5 block font-medium">Estado</span>
            <select
              id="filtro-estado"
              value={status}
              onChange={(event) => updateFilters({ status: event.target.value, page: '1' })}
              className={fieldClass.replace('mt-2 ', '')}
            >
              <option value="">Todos</option>
              <option value="OPEN">Abiertos</option>
              <option value="CLOSED">Cerrados</option>
            </select>
          </label>
        </form>
      </Panel>

      {loading ? (
        <p className="text-sm text-stone-600" role="status">Actualizando casos…</p>
      ) : null}

      {cases.items.length === 0 ? (
        <Feedback title="No hay casos con estos filtros" detail="Prueba otra búsqueda o cambia el estado." />
      ) : (
        <>
          <ul className="grid gap-3 md:hidden">
            {cases.items.map((item) => (
              <li key={item.id}>
                <CaseCard item={item} />
              </li>
            ))}
          </ul>

          <Panel className="hidden overflow-hidden md:block">
            <table className="w-full text-left text-sm">
              <caption className="sr-only">Casos de diferencia de la verificación</caption>
              <thead className="bg-paper/80 text-xs uppercase tracking-[0.12em] text-stone-500">
                <tr>
                  <th className="px-5 py-3.5 font-semibold" scope="col">Pedido</th>
                  <th className="px-5 py-3.5 font-semibold" scope="col">Producto</th>
                  <th className="px-5 py-3.5 font-semibold" scope="col">Pedida</th>
                  <th className="px-5 py-3.5 font-semibold" scope="col">Entregada</th>
                  <th className="px-5 py-3.5 font-semibold" scope="col">Facturada</th>
                  <th className="px-5 py-3.5 font-semibold" scope="col">Motivo</th>
                  <th className="px-5 py-3.5 font-semibold" scope="col">Estado</th>
                </tr>
              </thead>
              <tbody>
                {cases.items.map((item) => (
                  <tr key={item.id} className="border-t border-line transition hover:bg-accent-soft/40">
                    <td className="px-5 py-3.5">
                      <Link to={`/cases/${item.id}`} className="font-semibold text-accent hover:underline">{item.pedido_id}</Link>
                    </td>
                    <td className="px-5 py-3.5 font-mono text-[13px] text-stone-700">{item.producto_id}</td>
                    <td className="px-5 py-3.5 tabular-nums">{formatQuantity(item.cantidad_pedida)}</td>
                    <td className={`px-5 py-3.5 tabular-nums ${quantityTone(item.cantidad_entregada, item.cantidad_pedida)}`}>
                      {formatQuantity(item.cantidad_entregada)}
                      {item.cantidad_entregada !== null && item.cantidad_entregada !== item.cantidad_pedida ? (
                        <span className="mt-1 block text-[11px] font-medium">Distinta</span>
                      ) : null}
                    </td>
                    <td className={`px-5 py-3.5 tabular-nums ${quantityTone(item.cantidad_facturada, item.cantidad_pedida)}`}>
                      {formatQuantity(item.cantidad_facturada)}
                      {item.cantidad_facturada !== null && item.cantidad_facturada !== item.cantidad_pedida ? (
                        <span className="mt-1 block text-[11px] font-medium">Distinta</span>
                      ) : null}
                    </td>
                    <td className="px-5 py-3.5 text-stone-700">{item.motivo}</td>
                    <td className="px-5 py-3.5">
                      <StatusBadge status={item.estado} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Panel>
        </>
      )}

      <Panel className="flex flex-col gap-3 px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between">
        <p className="text-stone-600">{cases.total === 1 ? '1 caso' : `${cases.total} casos`} · página {cases.page} de {totalPages}</p>
        <div className="flex gap-2">
          <button
            type="button"
            disabled={cases.page <= 1}
            onClick={() => updateFilters({ page: String(cases.page - 1) })}
            className={secondaryButtonClass}
          >
            Anterior
          </button>
          <button
            type="button"
            disabled={cases.page >= totalPages}
            onClick={() => updateFilters({ page: String(cases.page + 1) })}
            className={primaryButtonClass}
          >
            Siguiente
          </button>
        </div>
      </Panel>
    </div>
  )
}

function CaseCard({ item }: { item: CaseItem }) {
  return (
    <article className="rounded-[1.75rem] border border-line bg-panel p-4 shadow-[0_18px_40px_rgba(28,25,23,0.05)]">
      <div className="flex items-start justify-between gap-3">
        <div>
          <Link to={`/cases/${item.id}`} className="text-lg font-semibold text-accent hover:underline">
            {item.pedido_id}
          </Link>
          <p className="mt-1 font-mono text-xs text-stone-600">{item.producto_id}</p>
        </div>
        <StatusBadge status={item.estado} />
      </div>
      <p className="mt-3 text-sm text-stone-700">{item.motivo}</p>
      <dl className="mt-4 grid grid-cols-3 gap-2 text-center">
        <QuantityStat label="Pedida" value={item.cantidad_pedida} />
        <QuantityStat label="Entregada" value={item.cantidad_entregada} baseline={item.cantidad_pedida} />
        <QuantityStat label="Facturada" value={item.cantidad_facturada} baseline={item.cantidad_pedida} />
      </dl>
    </article>
  )
}

function QuantityStat({
  label,
  value,
  baseline,
}: {
  label: string
  value: number | null
  baseline?: number | null
}) {
  const mismatch = value === null || (baseline !== undefined && value !== baseline)
  return (
    <div className={`rounded-2xl px-2 py-2 ${mismatch ? 'bg-warn-soft' : 'bg-paper'}`}>
      <dt className="text-[11px] font-medium text-stone-500">{label}</dt>
      <dd className={`mt-1 text-sm font-semibold tabular-nums ${mismatch ? 'text-warn' : ''}`}>
        {formatQuantity(value)}
      </dd>
      {mismatch ? (
        <p className="mt-1 text-[10px] font-medium text-warn">{value === null ? 'Ausente' : 'Distinta'}</p>
      ) : null}
    </div>
  )
}

function quantityTone(value: number | null, baseline: number | null) {
  return value === null || value !== baseline ? 'font-medium text-warn' : ''
}
