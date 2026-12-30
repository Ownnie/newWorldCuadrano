type FeedbackProps = {
  title: string
  detail?: string
}

export function Feedback({ title, detail }: FeedbackProps) {
  return (
    <section className="rounded-3xl border border-line bg-panel px-6 py-8 shadow-[0_12px_40px_rgba(28,25,23,0.06)]">
      <div className="mb-4 h-1.5 w-12 rounded-full bg-accent" />
      <h2 className="text-xl font-semibold tracking-tight">{title}</h2>
      {detail ? <p className="mt-2 max-w-xl text-sm leading-6 text-stone-600">{detail}</p> : null}
    </section>
  )
}
