import { useMemo, useRef, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import type { ImportIssue } from '@cuadrano/contracts'
import { ApiError, apiUpload } from '../api'
import { PageHeader, Panel, fieldClass, primaryButtonClass } from '../components/ui'
import type { Verification } from '../types'

const EXAMPLES = [
  { href: '/ejemplos/pedidos.csv', label: 'Pedidos' },
  { href: '/ejemplos/entregas.csv', label: 'Entregas' },
  { href: '/ejemplos/facturas.csv', label: 'Facturas' },
] as const

function fileKey(file: File | null) {
  if (!file) return ''
  return `${file.name}:${file.size}:${file.lastModified}`
}

function groupIssues(issues: ImportIssue[]) {
  const files = new Map<string, Map<number, ImportIssue[]>>()
  for (const issue of issues) {
    const rows = files.get(issue.archivo) ?? new Map<number, ImportIssue[]>()
    const current = rows.get(issue.fila) ?? []
    current.push(issue)
    rows.set(issue.fila, current)
    files.set(issue.archivo, rows)
  }
  return [...files.entries()].map(([archivo, rows]) => ({
    archivo,
    rows: [...rows.entries()]
      .sort(([left], [right]) => left - right)
      .map(([fila, items]) => ({ fila, items })),
  }))
}

export function NewVerificationPage() {
  const navigate = useNavigate()
  const submittingRef = useRef(false)
  const [nombre, setNombre] = useState('')
  const [pedidos, setPedidos] = useState<File | null>(null)
  const [entregas, setEntregas] = useState<File | null>(null)
  const [facturas, setFacturas] = useState<File | null>(null)
  const [attemptKey, setAttemptKey] = useState(() => crypto.randomUUID())
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [issues, setIssues] = useState<ImportIssue[]>([])

  const grouped = useMemo(() => groupIssues(issues), [issues])

  function startNewAttempt() {
    setAttemptKey(crypto.randomUUID())
    setError(null)
    setIssues([])
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submittingRef.current) return

    submittingRef.current = true
    setSubmitting(true)
    setError(null)
    setIssues([])

    const body = new FormData()
    body.set('nombre', nombre)
    if (pedidos) body.set('pedidos', pedidos)
    if (entregas) body.set('entregas', entregas)
    if (facturas) body.set('facturas', facturas)

    try {
      const created = await apiUpload<Verification>('/api/verifications', body, attemptKey)
      navigate(`/verifications/${created.id}`)
    } catch (reason: unknown) {
      if (reason instanceof ApiError) {
        setError(reason.message)
        setIssues(reason.issues)
      } else {
        setError('No se pudo importar la verificación.')
      }
    } finally {
      submittingRef.current = false
      setSubmitting(false)
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Importación"
        title="Nueva verificación"
        description="Sube los tres CSV. El backend valida el formato, concilia las cantidades y guarda el resultado."
        backTo="/verifications"
        backLabel="Volver al historial"
      />

      <Panel className="px-5 py-5">
        <h2 className="text-sm font-semibold tracking-tight">Ejemplos</h2>
        <p className="mt-1 text-sm leading-6 text-stone-600">
          Cada archivo usa encabezados fijos y cantidades enteras positivas. Máximo 1 MiB y 5000 filas.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          {EXAMPLES.map((example) => (
            <a
              key={example.href}
              href={example.href}
              download
              className="inline-flex min-h-11 items-center rounded-full border border-line bg-paper px-3 py-1.5 text-sm font-medium text-accent hover:border-accent/30"
            >
              Descargar {example.label}
            </a>
          ))}
        </div>
      </Panel>

      <Panel className="px-5 py-6">
        <form onSubmit={onSubmit} className="space-y-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-stone-500">Paso 1</p>
            <label htmlFor="nombre" className="mt-2 block text-sm font-medium">
              Nombre
            </label>
            <input
              id="nombre"
              name="nombre"
              value={nombre}
              required
              aria-invalid={issues.some((issue) => issue.campo === 'nombre') || undefined}
              aria-describedby={error ? 'import-error' : undefined}
              onChange={(event) => {
                setNombre(event.target.value)
                startNewAttempt()
              }}
              className={fieldClass}
              autoComplete="off"
              placeholder="Por ejemplo, revisión de diciembre"
            />
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-stone-500">Paso 2</p>
            <p className="mt-2 text-sm font-medium">Archivos CSV</p>
            <div className="mt-3 grid gap-3 lg:grid-cols-3">
              <FileField
                id="pedidos"
                label="Pedidos"
                hint="pedido_id,producto_id,cantidad"
                file={pedidos}
                onChange={(file) => {
                  setPedidos(file)
                  startNewAttempt()
                }}
              />
              <FileField
                id="entregas"
                label="Entregas"
                hint="entrega_id,pedido_id,producto_id,cantidad"
                file={entregas}
                onChange={(file) => {
                  setEntregas(file)
                  startNewAttempt()
                }}
              />
              <FileField
                id="facturas"
                label="Facturas"
                hint="factura_id,pedido_id,producto_id,cantidad"
                file={facturas}
                onChange={(file) => {
                  setFacturas(file)
                  startNewAttempt()
                }}
              />
            </div>
          </div>

          {error ? (
            <div id="import-error" className="rounded-2xl border border-warn/20 bg-warn-soft px-4 py-3 text-sm text-warn" role="alert">
              <p className="font-medium">{error}</p>
              {grouped.length > 0 ? (
                <div className="mt-3 space-y-3">
                  {grouped.map((file) => (
                    <div key={file.archivo}>
                      <p className="font-semibold">{file.archivo}</p>
                      <ul className="mt-1 space-y-1">
                        {file.rows.map((row) => (
                          <li key={`${file.archivo}-${row.fila}`}>
                            Fila {row.fila}:{' '}
                            {row.items.map((item) => `${item.campo}: ${item.motivo}`).join(' ')}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              ) : null}
            </div>
          ) : null}

          <button type="submit" disabled={submitting} className={primaryButtonClass}>
            {submitting ? 'Importando…' : 'Importar verificación'}
          </button>
        </form>
      </Panel>
    </div>
  )
}

function FileField({
  id,
  label,
  hint,
  file,
  onChange,
}: {
  id: string
  label: string
  hint: string
  file: File | null
  onChange: (file: File | null) => void
}) {
  return (
    <div className={`rounded-3xl border p-4 ${file ? 'border-accent/30 bg-accent-soft/50' : 'border-dashed border-line bg-paper/70'}`}>
      <label htmlFor={id} className="block text-sm font-semibold">
        {label}
      </label>
      <p className="mt-1 font-mono text-[11px] leading-5 text-stone-500">{hint}</p>
      <input
        id={id}
        name={id}
        type="file"
        accept=".csv,text/csv"
        required
        onChange={(event) => onChange(event.target.files?.[0] ?? null)}
        className="mt-3 block w-full min-w-0 text-sm file:mr-3 file:min-h-11 file:rounded-full file:border-0 file:bg-accent file:px-3 file:py-2 file:text-sm file:font-medium file:text-white"
      />
      {file && fileKey(file) ? (
        <p className="mt-2 truncate text-xs font-medium text-accent">{file.name}</p>
      ) : null}
    </div>
  )
}
