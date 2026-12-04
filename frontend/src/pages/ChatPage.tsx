import { useEffect, useRef, useState } from "react"

import type { ChatMessage } from "../App"
import { Button } from "../components/ui/button"
import { Textarea } from "../components/ui/textarea"
import type { AskResponse } from "../lib/api"
import type { Copy } from "../lib/copy"

export function ChatPage({
  text,
  messages,
  asking,
  onAsk,
  onClear,
}: {
  text: Copy
  messages: ChatMessage[]
  asking: boolean
  onAsk: (question: string) => void
  onClear: () => void
}) {
  const [draft, setDraft] = useState("")
  const endRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" })
  }, [messages.length, asking])

  function send() {
    if (draft.trim().length < 2 || asking) return
    onAsk(draft)
    setDraft("")
  }

  return (
    <div className="mx-auto max-w-3xl pt-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-4xl text-ink md:text-5xl">{text.chatTitle}</h1>
          <p className="mt-3 max-w-2xl leading-7 text-ink/75">{text.chatLead}</p>
        </div>
        {messages.length > 0 ? (
          <Button type="button" variant="ghost" onClick={onClear} disabled={asking}>
            {text.chatClear}
          </Button>
        ) : null}
      </div>

      <div className="mt-8 space-y-5" aria-live="polite">
        {messages.length === 0 ? (
          <div className="rounded-[1.75rem] border border-dashed border-line p-6">
            <p className="text-ink/70">{text.chatEmpty}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              {text.popular.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => onAsk(item)}
                  className="rounded-full border border-line bg-card px-4 py-2 text-left text-sm transition hover:border-brass focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brass"
                >
                  {item}
                </button>
              ))}
            </div>
          </div>
        ) : null}

        {messages.map((message) => {
          if (message.role === "user") {
            return (
              <div key={message.id} className="flex justify-end">
                <div className="max-w-[85%] rounded-[1.5rem] rounded-br-md bg-pine px-5 py-3 text-paper">
                  <p className="text-[0.7rem] font-semibold uppercase tracking-[0.16em] text-paper/60">{text.you}</p>
                  <p className="mt-1 whitespace-pre-line leading-7">{message.text}</p>
                </div>
              </div>
            )
          }
          if (message.role === "error") {
            return (
              <div key={message.id} role="alert" className="rounded-[1.5rem] border border-brass/50 bg-card px-5 py-4 text-sm">
                <span className="font-semibold text-brass">{text.errorPrefix}: </span>
                {message.text}
              </div>
            )
          }
          return <AnswerCard key={message.id} text={text} answer={message.response} />
        })}

        {asking ? (
          <div role="status" className="flex items-center gap-3 rounded-[1.5rem] border border-line bg-card px-5 py-4 text-sm text-ink/70">
            <span className="flex gap-1" aria-hidden="true">
              <span className="size-2 animate-bounce rounded-full bg-brass [animation-delay:-0.3s]" />
              <span className="size-2 animate-bounce rounded-full bg-brass [animation-delay:-0.15s]" />
              <span className="size-2 animate-bounce rounded-full bg-brass" />
            </span>
            {text.chatWaiting}
          </div>
        ) : null}
        <div ref={endRef} />
      </div>

      <form
        className="sticky bottom-4 mt-8 rounded-[1.75rem] border border-line bg-card p-3 shadow-[0_10px_30px_rgb(23_56_44_/_0.12)]"
        onSubmit={(event) => {
          event.preventDefault()
          send()
        }}
      >
        <label htmlFor="chat-question" className="sr-only">
          {text.chatPlaceholder}
        </label>
        <Textarea
          id="chat-question"
          value={draft}
          maxLength={800}
          placeholder={text.chatPlaceholder}
          className="min-h-20 border-0 bg-transparent focus:border-0"
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
              event.preventDefault()
              send()
            }
          }}
        />
        <div className="flex items-center justify-between gap-3 px-2">
          <p className="hidden text-xs text-ink/50 sm:block">{text.chatHint}</p>
          <Button type="submit" disabled={asking || draft.trim().length < 2} className="ml-auto">
            {text.chatSend}
          </Button>
        </div>
      </form>
    </div>
  )
}

function AnswerCard({ text, answer }: { text: Copy; answer: AskResponse }) {
  const label =
    answer.model === "gemini"
      ? "AI · Gemini"
      : answer.model === "openai"
        ? "AI · OpenAI"
        : answer.ai_used
          ? text.fromModel
          : text.fromDatabase
  const documents = answer.catalog.filter((item) => item.kind === "document")

  return (
    <article className="rounded-[1.5rem] rounded-bl-md border border-line bg-card p-5 md:p-6">
      <div className="flex items-center gap-2">
        <span className="rounded-full bg-brass/15 px-3 py-1 text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-brass">
          {label}
        </span>
      </div>
      <p className="mt-3 whitespace-pre-line leading-7">{answer.answer}</p>

      {answer.citations.length > 0 ? (
        <div className="mt-5">
          <p className="text-sm font-semibold text-pine">{text.sourcesTitle}</p>
          <ul className="mt-2 space-y-2">
            {answer.citations.map((citation, index) => (
              <li key={`${citation.kind}-${citation.title}-${index}`} className="rounded-2xl border-l-4 border-brass bg-paper px-4 py-3">
                <p className="font-semibold">
                  {citation.article_number ? `${citation.article_number}. ` : ""}
                  {citation.title}
                </p>
                <p className="mt-1 text-sm leading-6 text-ink/80">{citation.excerpt}</p>
                {citation.source_url ? (
                  <a
                    className="mt-2 inline-block text-sm font-semibold text-moss underline decoration-brass underline-offset-4"
                    href={citation.source_url}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {text.openSource} ↗
                  </a>
                ) : null}
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <p className="mt-4 rounded-2xl bg-paper px-4 py-3 text-sm text-ink/75">{text.noCitation}</p>
      )}

      {documents.length > 0 ? (
        <div className="mt-4">
          <p className="text-sm font-semibold text-pine">{text.relatedDocs}</p>
          <ul className="mt-1 space-y-1 text-sm">
            {documents.map((item) => (
              <li key={item.title}>
                {item.source_url ? (
                  <a className="text-moss underline" href={item.source_url} target="_blank" rel="noreferrer">
                    {item.title}
                  </a>
                ) : (
                  item.title
                )}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <p className="mt-4 border-t border-line pt-3 text-xs text-ink/60">{answer.disclaimer}</p>
    </article>
  )
}
