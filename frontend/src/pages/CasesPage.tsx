import { useMemo, useState } from "react"

import type { LegalData } from "../App"
import { Button } from "../components/ui/button"
import type { LegalArticle, LegalCase } from "../lib/api"
import type { Copy } from "../lib/copy"
import { cn } from "../lib/utils"

export function CasesPage({
  text,
  data,
  category,
  onCategory,
  onAsk,
}: {
  text: Copy
  data: LegalData
  category: number | null
  onCategory: (categoryId: number | null) => void
  onAsk: (question: string) => void
}) {
  const [query, setQuery] = useState("")

  const articlesById = useMemo(
    () => new Map(data.articles.map((article) => [article.article_id, article])),
    [data.articles],
  )
  const categoryByDocument = useMemo(
    () => new Map(data.documents.map((document) => [document.document_id, document.category_id])),
    [data.documents],
  )

  function categoryOf(item: LegalCase): number | null {
    const article = item.article_id != null ? articlesById.get(item.article_id) : undefined
    return article ? (categoryByDocument.get(article.document_id) ?? null) : null
  }

  const needle = query.trim().toLowerCase()
  const visible = data.cases.filter((item) => {
    if (category != null && categoryOf(item) !== category) return false
    if (!needle) return true
    const article = item.article_id != null ? articlesById.get(item.article_id) : undefined
    return [item.situation, item.recommended_action, item.responsibility, article?.article_title, article?.article_number]
      .filter(Boolean)
      .some((value) => value!.toLowerCase().includes(needle))
  })

  return (
    <div className="pt-10">
      <h1 className="font-serif text-4xl text-ink md:text-5xl">{text.casesTitle}</h1>
      <p className="mt-3 max-w-2xl leading-7 text-ink/75">{text.casesLead}</p>

      <div className="mt-8 flex flex-col gap-4">
        <label htmlFor="cases-search" className="sr-only">
          {text.casesSearch}
        </label>
        <input
          id="cases-search"
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={text.casesSearch}
          className="w-full rounded-full border border-line bg-card px-5 py-3 outline-none placeholder:text-ink/40 focus:border-brass focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brass md:max-w-md"
        />
        {data.categories.length > 0 ? (
          <div className="flex flex-wrap gap-2" role="group" aria-label={text.areasTitle}>
            <FilterChip active={category == null} onClick={() => onCategory(null)}>
              {text.allAreas}
            </FilterChip>
            {data.categories.map((item) => (
              <FilterChip key={item.category_id} active={category === item.category_id} onClick={() => onCategory(item.category_id)}>
                {item.category_name}
              </FilterChip>
            ))}
          </div>
        ) : null}
      </div>

      <div className="mt-8">
        {data.loading ? (
          <p className="text-ink/60">{text.loading}</p>
        ) : data.error && data.cases.length === 0 ? (
          <Notice>{text.offline}</Notice>
        ) : data.cases.length === 0 ? (
          <Notice>{text.casesEmpty}</Notice>
        ) : visible.length === 0 ? (
          <Notice>{text.casesNoMatch}</Notice>
        ) : (
          <ul className="grid gap-5 lg:grid-cols-2">
            {visible.map((item) => (
              <CaseCard
                key={item.case_id}
                text={text}
                item={item}
                article={item.article_id != null ? articlesById.get(item.article_id) : undefined}
                onAsk={onAsk}
              />
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}

function FilterChip({ active, onClick, children }: { active: boolean; onClick: () => void; children: string }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "rounded-full border px-4 py-2 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brass",
        active ? "border-pine bg-pine text-paper" : "border-line bg-card text-ink/75 hover:border-brass",
      )}
    >
      {children}
    </button>
  )
}

function Notice({ children }: { children: string }) {
  return <p className="rounded-[1.5rem] border border-dashed border-line px-6 py-8 text-center text-ink/65">{children}</p>
}

function CaseCard({
  text,
  item,
  article,
  onAsk,
}: {
  text: Copy
  item: LegalCase
  article: LegalArticle | undefined
  onAsk: (question: string) => void
}) {
  const [open, setOpen] = useState(false)

  return (
    <li className="flex flex-col rounded-[1.75rem] border border-line bg-card p-6">
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brass">{text.situation}</p>
      <h2 className="mt-2 font-serif text-2xl leading-snug text-ink">{item.situation}</h2>

      {item.recommended_action ? (
        <div className="mt-5 rounded-2xl bg-moss/10 px-4 py-3">
          <p className="text-sm font-semibold text-moss">✓ {text.action}</p>
          <p className="mt-1 whitespace-pre-line text-sm leading-6">{item.recommended_action}</p>
        </div>
      ) : null}

      {item.responsibility ? (
        <div className="mt-3 rounded-2xl bg-brass/10 px-4 py-3">
          <p className="text-sm font-semibold text-brass">! {text.responsibility}</p>
          <p className="mt-1 whitespace-pre-line text-sm leading-6">{item.responsibility}</p>
        </div>
      ) : null}

      {article ? (
        <div className="mt-4 border-t border-line pt-4">
          <p className="text-sm font-semibold text-pine">{text.basedOn}</p>
          <p className="mt-1 text-sm">
            {article.document_title ? `${article.document_title}, ` : ""}
            {article.article_number}
            {article.article_title ? ` — ${article.article_title}` : ""}
          </p>
          {article.explanation ? (
            <p className="mt-2 text-sm leading-6 text-ink/80">
              <span className="font-semibold">{text.simple}: </span>
              {article.explanation}
            </p>
          ) : null}
          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">
            <button
              type="button"
              aria-expanded={open}
              onClick={() => setOpen((value) => !value)}
              className="font-semibold text-moss underline decoration-brass underline-offset-4"
            >
              {open ? text.hideArticle : text.showArticle}
            </button>
            {article.source_url ? (
              <a className="font-semibold text-moss underline decoration-brass underline-offset-4" href={article.source_url} target="_blank" rel="noreferrer">
                {text.openSource} ↗
              </a>
            ) : null}
          </div>
          {open ? (
            <blockquote className="mt-3 max-h-64 overflow-y-auto whitespace-pre-line rounded-2xl bg-paper px-4 py-3 text-sm leading-6 text-ink/85">
              {article.article_text}
            </blockquote>
          ) : null}
        </div>
      ) : null}

      <div className="mt-auto pt-5">
        <Button type="button" variant="ghost" className="border border-line" onClick={() => onAsk(item.situation)}>
          {text.askAbout} →
        </Button>
      </div>
    </li>
  )
}
