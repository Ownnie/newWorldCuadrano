import { statusLabel } from '../format'

export function StatusBadge({ status }: { status: 'OPEN' | 'CLOSED' }) {
  const open = status === 'OPEN'

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${
        open ? 'bg-warn-soft text-warn' : 'bg-closed-soft text-closed'
      }`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${open ? 'bg-warn' : 'bg-closed'}`} aria-hidden="true" />
      {statusLabel(status)}
    </span>
  )
}
