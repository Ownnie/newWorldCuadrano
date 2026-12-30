import { useMemo, useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import type { ImportIssue } from '@cuadrano/contracts'
import { ApiError, apiUpload } from '../api'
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
      <div>
        <Link to="/verifications" className="text-sm font-medium text-accent hover:underline">
          Volver al historial
        </Link>
        <p className="mt-4 text-sm font-medium text-accent">Importación</p>
        <h2 className="mt-1 text-3xl font-semibold tracking-tight">Nueva verificación</h2>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-stone-600">
          Sube los tres CSV. El backend valida el formato, concilia las cantidades y guarda el resultado.
        </p>
      </div>

      <section className="rounded-3xl border border-line bg-panel px-5 py-5 shadow-[0_10px_30px_rgba(28,25,23,0.05)]">
        <h3 className="text-sm font-semibold tracking-tight">Ejemplos</h3>
        <p className="mt-1 text-sm text-stone-600">
          Cada archivo usa encabezados fijos y cantidades enteras positivas. Máximo 1 MiB y 5000 filas.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          {EXAMPLES.map((example) => (
            <a
              key={example.href}
              href={example.href}
              download
              className="rounded-full border border-line bg-paper px-3 py-1.5 text-sm font-medium text-accent hover:border-accent/30"
            >
              Descargar {example.label}
            </a>
          ))}
        </div>
      </section>

      <form
        onSubmit={onSubmit}
        className="space-y-5 rounded-3xl border border-line bg-panel px-5 py-6 shadow-[0_10px_30px_rgba(28,25,23,0.05)]"
      >
        <div>
          <label htmlFor="nombre" className="block text-sm font-medium">
            Nombre
          </label>
          <input
            id="nombre"
            name="nombre"
            value={nombre}
            onChange={(event) => {
              setNombre(event.target.value)
              startNewAttempt()
            }}
            className="mt-2 w-full rounded-2xl border border-line bg-paper px-3 py-2.5 text-sm outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            autoComplete="off"
          />
        </div>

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

        {error ? (
          <div className="rounded-2xl border border-warn/20 bg-warn-soft px-4 py-3 text-sm text-warn" role="alert">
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

        <button
          type="submit"
          disabled={submitting}
          className="rounded-full bg-accent px-4 py-2.5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting ? 'Importando…' : 'Importar verificación'}
        </button>
      </form>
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
    <div>
      <label htmlFor={id} className="block text-sm font-medium">
        {label}
      </label>
      <p className="mt-1 text-xs text-stone-500">{hint}</p>
      <input
        id={id}
        name={id}
        type="file"
        accept=".csv,text/csv"
        onChange={(event) => onChange(event.target.files?.[0] ?? null)}
        className="mt-2 block w-full text-sm file:mr-3 file:rounded-full file:border-0 file:bg-accent-soft file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-accent"
      />
      {file ? <p className="mt-1 text-xs text-stone-600">{fileKey(file) ? file.name : ''}</p> : null}
    </div>
  )
}
