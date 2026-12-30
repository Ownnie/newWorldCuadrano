import { useEffect, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { ApiError, apiGet } from '../api'
import { Feedback } from '../components/Feedback'
import { StatusBadge } from '../components/StatusBadge'
import { formatQuantity } from '../format'
import type { CaseListResponse, Verification } from '../types'

export function VerificationDetailPage() {
  const { id = '' } = useParams()
  const [params, setParams] = useSearchParams()
  const search = params.get('search') ?? ''
  const status = params.get('status') ?? ''
  const page = params.get('page') ?? '1'

  const requestKey = `${id}|${search}|${status}|${page}`
  const [result, setResult] = useState<{
    key: string
    verification: Verification | null
    cases: CaseListResponse | null
    error: string | null
    missing: boolean
  } | null>(null)

  useEffect(() => {
    let cancelled = false
    const query = new URLSearchParams()
    if (search) query.set('search', search)
    if (status) query.set('status', status)
    query.set('page', page)

    Promise.all([
      apiGet<Verification>(`/api/verifications/${id}`),
      apiGet<CaseListResponse>(`/api/verifications/${id}/cases?${query.toString()}`),
    ])
      .then(([detail, list]) => {
        if (cancelled) return
        setResult({ key: requestKey, verification: detail, cases: list, error: null, missing: false })
      })
      .catch((reason: unknown) => {
        if (cancelled) return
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
      cancelled = true
    }
  }, [id, page, requestKey, search, status])

  const loading = result?.key !== requestKey
  const verification = loading ? null : result.verification
  const cases = loading ? null : result.cases
  const error = loading ? null : result.error
  const missing = loading ? false : result.missing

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

  if (loading) return <Feedback title="Cargando bandeja" detail="Estamos consultando los casos de esta verificación." />
  if (missing) {
    return (
      <div className="space-y-4">
        <Link to="/verifications" className="text-sm font-medium text-accent hover:underline">Volver al historial</Link>
        <Feedback title="Verificación no encontrada" detail="Ese identificador no existe." />
      </div>
    )
  }
  if (error) return <Feedback title="No se pudo cargar la bandeja" detail={error} />
  if (!verification || !cases) return <Feedback title="Verificación no encontrada" />

  const totalPages = Math.max(1, Math.ceil(cases.total / cases.pageSize))

  return (
    <div className="space-y-6">
      <div>
        <Link to="/verifications" className="text-sm font-medium text-accent hover:underline">Volver al historial</Link>
        <p className="mt-4 text-sm font-medium text-accent">Bandeja</p>
        <h2 className="mt-1 text-3xl font-semibold tracking-tight">{verification.nombre}</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          <FileChip label="Pedidos" name={verification.archivo_pedidos} />
          <FileChip label="Entregas" name={verification.archivo_entregas} />
          <FileChip label="Facturas" name={verification.archivo_facturas} />
        </div>
      </div>

      <form className="grid gap-4 rounded-3xl border border-line bg-panel p-4 shadow-[0_10px_30px_rgba(28,25,23,0.05)] md:grid-cols-[1fr_200px]" onSubmit={(event) => event.preventDefault()}>
        <label className="text-sm">
          <span className="mb-1.5 block font-medium">Buscar pedido</span>
          <input
            value={search}
            onChange={(event) => updateFilters({ search: event.target.value, page: '1' })}
            placeholder="PED"
            className="w-full rounded-2xl border border-line bg-white px-3.5 py-2.5 outline-none transition focus:border-accent focus:ring-4 focus:ring-accent/10"
          />
        </label>
        <label className="text-sm">
          <span className="mb-1.5 block font-medium">Estado</span>
          <select
            value={status}
            onChange={(event) => updateFilters({ status: event.target.value, page: '1' })}
            className="w-full rounded-2xl border border-line bg-white px-3.5 py-2.5 outline-none transition focus:border-accent focus:ring-4 focus:ring-accent/10"
          >
            <option value="">Todos</option>
            <option value="OPEN">Abiertos</option>
            <option value="CLOSED">Cerrados</option>
          </select>
        </label>
      </form>

      {cases.items.length === 0 ? (
        <Feedback title="No hay casos con estos filtros" detail="Prueba otra búsqueda o cambia el estado." />
      ) : (
        <section className="overflow-hidden rounded-3xl border border-line bg-panel shadow-[0_10px_30px_rgba(28,25,23,0.05)]">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="bg-paper/80 text-xs uppercase tracking-[0.12em] text-stone-500">
                <tr>
                  <th className="px-5 py-3.5 font-semibold">Pedido</th>
                  <th className="px-5 py-3.5 font-semibold">Producto</th>
                  <th className="px-5 py-3.5 font-semibold">Pedida</th>
                  <th className="px-5 py-3.5 font-semibold">Entregada</th>
                  <th className="px-5 py-3.5 font-semibold">Facturada</th>
                  <th className="px-5 py-3.5 font-semibold">Motivo</th>
                  <th className="px-5 py-3.5 font-semibold">Estado</th>
                </tr>
              </thead>
              <tbody>
                {cases.items.map((item) => (
                  <tr key={item.id} className="border-t border-line transition hover:bg-accent-soft/40">
                    <td className="px-5 py-3.5">
                      <Link to={`/cases/${item.id}`} className="font-semibold text-accent hover:underline">{item.pedido_id}</Link>
                    </td>
                    <td className="px-5 py-3.5 text-stone-700">{item.producto_id}</td>
                    <td className="px-5 py-3.5 tabular-nums">{formatQuantity(item.cantidad_pedida)}</td>
                    <td className={`px-5 py-3.5 tabular-nums ${item.cantidad_entregada === null ? 'font-medium text-warn' : ''}`}>
                      {formatQuantity(item.cantidad_entregada)}
                    </td>
                    <td className={`px-5 py-3.5 tabular-nums ${item.cantidad_facturada === null ? 'font-medium text-warn' : ''}`}>
                      {formatQuantity(item.cantidad_facturada)}
                    </td>
                    <td className="px-5 py-3.5 text-stone-700">{item.motivo}</td>
                    <td className="px-5 py-3.5">
                      <StatusBadge status={item.estado} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <div className="flex flex-col gap-3 rounded-3xl border border-line bg-panel px-4 py-3 text-sm shadow-[0_10px_30px_rgba(28,25,23,0.04)] sm:flex-row sm:items-center sm:justify-between">
        <p className="text-stone-600">{cases.total === 1 ? '1 caso' : `${cases.total} casos`} · página {cases.page} de {totalPages}</p>
        <div className="flex gap-2">
          <button
            type="button"
            disabled={cases.page <= 1}
            onClick={() => updateFilters({ page: String(cases.page - 1) })}
            className="rounded-2xl border border-line bg-white px-3.5 py-2 font-medium transition hover:border-accent/40 disabled:opacity-40"
          >
            Anterior
          </button>
          <button
            type="button"
            disabled={cases.page >= totalPages}
            onClick={() => updateFilters({ page: String(cases.page + 1) })}
            className="rounded-2xl bg-accent px-3.5 py-2 font-medium text-white transition hover:bg-accent/90 disabled:bg-stone-300"
          >
            Siguiente
          </button>
        </div>
      </div>
    </div>
  )
}

function FileChip({ label, name }: { label: string; name: string }) {
  return (
    <span className="rounded-full border border-line bg-panel px-2.5 py-1 text-xs text-stone-600">
      <span className="font-medium text-ink">{label}</span>
      {' · '}
      {name}
    </span>
  )
}
