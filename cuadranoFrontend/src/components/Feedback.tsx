import type { ReactNode } from 'react'
import { Panel } from './ui'

type FeedbackProps = {
  title: string
  detail?: string
  action?: ReactNode
  tone?: 'status' | 'alert'
}

export function Feedback({ title, detail, action, tone = 'status' }: FeedbackProps) {
  return (
    <Panel className="px-6 py-8">
      <div role={tone === 'alert' ? 'alert' : 'status'}>
        <div className="mb-4 h-1.5 w-12 rounded-full bg-accent" />
        <h2 className="text-xl font-semibold tracking-tight">{title}</h2>
        {detail ? <p className="mt-2 max-w-xl text-sm leading-6 text-stone-600">{detail}</p> : null}
        {action ? <div className="mt-5">{action}</div> : null}
      </div>
    </Panel>
  )
}
