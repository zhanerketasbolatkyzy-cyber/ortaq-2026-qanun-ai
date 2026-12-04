import { useState } from "react"

import type { LegalData } from "../App"
import { Button } from "../components/ui/button"
import type { Copy } from "../lib/copy"

export function HomePage({
  text,
  data,
  onAsk,
  onOpenCases,
}: {
  text: Copy
  data: LegalData
  onAsk: (question: string) => void
  onOpenCases: (categoryId: number | null) => void
}) {
  const [question, setQuestion] = useState("")

  const counts = data.health
    ? [
        { label: text.stats.categories, value: data.health.categories },
        { label: text.stats.documents, value: data.health.documents },
        { label: text.stats.articles, value: data.health.articles },
        { label: text.stats.cases, value: data.health.cases },
      ]
    : null

  return (
    <div className="space-y-16 pt-10 md:pt-16">
      {/* Hero */}
      <section className="grid items-center gap-10 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-brass">{text.heroEyebrow}</p>
          <h1 className="mt-4 font-serif text-5xl leading-[1.05] text-ink md:text-6xl">{text.heroTitle}</h1>
          <p className="mt-5 max-w-xl text-lg leading-8 text-ink/80">{text.heroLead}</p>

          <form
            className="mt-8 flex flex-col gap-3 rounded-[1.75rem] border border-line bg-card p-2 shadow-[8px_8px_0_0_rgb(23_56_44_/_0.08)] sm:flex-row"
            onSubmit={(event) => {
              event.preventDefault()
              onAsk(question)
            }}
          >
            <label htmlFor="hero-question" className="sr-only">
              {text.heroPlaceholder}
            </label>
            <input
              id="hero-question"
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
              placeholder={text.heroPlaceholder}
              maxLength={800}
              className="min-w-0 flex-1 rounded-[1.25rem] bg-transparent px-4 py-3 text-base outline-none placeholder:text-ink/40 focus-visible:outline-2 focus-visible:outline-brass"
            />
            <Button type="submit" disabled={question.trim().length < 2}>
              {text.heroSubmit}
            </Button>
          </form>
          <p className="mt-3 text-sm text-ink/60">{text.disclaimer}</p>
        </div>

        <div className="rounded-[2rem] bg-pine p-6 text-paper md:p-8">
          <p className="font-serif text-2xl">{text.popularTitle}</p>
          <ul className="mt-5 space-y-2">
            {text.popular.map((item) => (
              <li key={item}>
                <button
                  type="button"
                  onClick={() => onAsk(item)}
                  className="group flex w-full items-center justify-between gap-3 rounded-2xl bg-white/10 px-4 py-3 text-left text-sm transition hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brass"
                >
                  <span>{item}</span>
                  <span aria-hidden="true" className="text-brass transition group-hover:translate-x-1">
                    →
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Stats */}
      <section aria-labelledby="stats-title">
        <h2 id="stats-title" className="sr-only">
          {text.statsTitle}
        </h2>
        {counts ? (
          <dl className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {counts.map((item) => (
              <div key={item.label} className="rounded-[1.5rem] border border-line bg-card px-5 py-4">
                <dd className="font-serif text-4xl text-pine">{item.value}</dd>
                <dt className="mt-1 text-sm text-ink/70">{item.label}</dt>
              </div>
            ))}
          </dl>
        ) : (
          <p className="rounded-[1.5rem] border border-dashed border-line px-5 py-4 text-sm text-ink/60">
            {data.loading ? text.loading : text.statsOffline}
          </p>
        )}
      </section>

      {/* How it works */}
      <section>
        <h2 className="font-serif text-3xl text-ink md:text-4xl">{text.howTitle}</h2>
        <ol className="mt-6 grid gap-4 md:grid-cols-3">
          {text.how.map((step, index) => (
            <li key={step.title} className="rounded-[1.5rem] border border-line bg-card p-6">
              <span className="grid size-10 place-items-center rounded-full bg-brass/15 font-serif text-xl text-brass">
                {index + 1}
              </span>
              <p className="mt-4 text-lg font-semibold">{step.title}</p>
              <p className="mt-2 text-sm leading-6 text-ink/75">{step.text}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Areas of law */}
      {data.categories.length > 0 ? (
        <section>
          <h2 className="font-serif text-3xl text-ink md:text-4xl">{text.areasTitle}</h2>
          <p className="mt-2 text-ink/70">{text.areasLead}</p>
          <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {data.categories.map((category) => (
              <li key={category.category_id}>
                <button
                  type="button"
                  onClick={() => onOpenCases(category.category_id)}
                  className="h-full w-full rounded-[1.5rem] border border-line bg-card p-5 text-left transition hover:-translate-y-0.5 hover:border-brass"
                >
                  <p className="font-semibold text-pine">{category.category_name}</p>
                  {category.description ? <p className="mt-1 text-sm text-ink/70">{category.description}</p> : null}
                </button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {/* Cases CTA */}
      <section className="flex flex-col items-start justify-between gap-6 rounded-[2rem] border border-brass/40 bg-card p-8 md:flex-row md:items-center">
        <div className="max-w-2xl">
          <h2 className="font-serif text-3xl text-ink">{text.casesCtaTitle}</h2>
          <p className="mt-2 text-ink/75">{text.casesCtaText}</p>
        </div>
        <Button type="button" onClick={() => onOpenCases(null)}>
          {text.casesCtaButton} →
        </Button>
      </section>

      {/* Team */}
      <section>
        <h2 className="font-serif text-3xl text-ink md:text-4xl">{text.teamTitle}</h2>
        <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {text.team.map((member) => (
            <li key={member.name} className="rounded-[1.5rem] border border-line bg-card p-5">
              <span className="grid size-12 place-items-center rounded-full bg-pine font-serif text-xl text-paper">
                {member.name.charAt(0)}
              </span>
              <p className="mt-3 font-semibold">{member.name}</p>
              <p className="mt-1 text-sm leading-5 text-ink/70">{member.role}</p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
