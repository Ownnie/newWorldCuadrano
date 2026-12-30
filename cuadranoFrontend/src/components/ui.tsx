import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'

export function PageHeader({
  eyebrow,
  title,
  description,
  backTo,
  backLabel,
  actions,
}: {
  eyebrow: string
  title: string
  description?: string
  backTo?: string
  backLabel?: string
  actions?: ReactNode
}) {
  return (
    <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {backTo && backLabel ? (
          <Link to={backTo} className="text-sm font-medium text-accent hover:underline">
            {backLabel}
          </Link>
        ) : null}
        <p className={`text-sm font-medium text-accent ${backTo ? 'mt-4' : ''}`}>{eyebrow}</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight sm:text-4xl">{title}</h1>
        {description ? (
          <p className="mt-2 max-w-2xl text-sm leading-6 text-stone-600">{description}</p>
        ) : null}
      </div>
      {actions ? <div className="shrink-0">{actions}</div> : null}
    </div>
  )
}

export function Panel({
  children,
  className = '',
}: {
  children: ReactNode
  className?: string
}) {
  return (
    <section className={`rounded-[1.75rem] border border-line bg-panel shadow-[0_18px_40px_rgba(28,25,23,0.05)] ${className}`}>
      {children}
    </section>
  )
}

export function FileChip({ label, name }: { label: string; name: string }) {
  return (
    <span className="inline-flex max-w-full items-center gap-2 rounded-full border border-line bg-paper px-2.5 py-1 text-xs text-stone-600">
      <span className="font-semibold text-ink">{label}</span>
      <span className="truncate">{name}</span>
    </span>
  )
}

export const primaryButtonClass =
  'inline-flex min-h-11 items-center justify-center rounded-full bg-accent px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-accent/90 disabled:cursor-not-allowed disabled:bg-stone-300'

export const secondaryButtonClass =
  'inline-flex min-h-11 items-center justify-center rounded-full border border-line bg-panel px-4 py-2.5 text-sm font-semibold text-ink transition hover:border-accent/40 disabled:cursor-not-allowed disabled:opacity-40'

export const fieldClass =
  'mt-2 w-full rounded-2xl border border-line bg-white px-3.5 py-2.5 text-sm outline-none transition focus:border-accent focus:ring-4 focus:ring-accent/10 disabled:bg-stone-100'
