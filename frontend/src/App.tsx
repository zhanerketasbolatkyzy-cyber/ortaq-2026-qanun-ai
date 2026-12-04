import { useCallback, useEffect, useRef, useState } from "react"

import { Footer, Header } from "./components/Layout"
import {
  askQuestion,
  getArticles,
  getCases,
  getCategories,
  getDocuments,
  getHealth,
  type AskResponse,
  type Category,
  type Health,
  type LegalArticle,
  type LegalCase,
  type LegalDocument,
} from "./lib/api"
import { copy, type Language } from "./lib/copy"
import { navigate, useRoute } from "./lib/router"
import { CasesPage } from "./pages/CasesPage"
import { ChatPage } from "./pages/ChatPage"
import { HomePage } from "./pages/HomePage"

export type LegalData = {
  loading: boolean
  error: string
  health: Health | null
  categories: Category[]
  documents: LegalDocument[]
  articles: LegalArticle[]
  cases: LegalCase[]
}

export type ChatMessage =
  | { id: number; role: "user"; text: string }
  | { id: number; role: "assistant"; response: AskResponse }
  | { id: number; role: "error"; text: string }

const emptyData: LegalData = {
  loading: true,
  error: "",
  health: null,
  categories: [],
  documents: [],
  articles: [],
  cases: [],
}

function initialLanguage(): Language {
  try {
    const saved = window.localStorage.getItem("qanun-language")
    if (saved === "kk" || saved === "ru" || saved === "en") return saved
  } catch {
    // Storage can be unavailable (private mode); fall back to Kazakh.
  }
  return "kk"
}

export default function App() {
  const route = useRoute()
  const [language, setLanguageState] = useState<Language>(initialLanguage)
  const [data, setData] = useState<LegalData>(emptyData)
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [asking, setAsking] = useState(false)
  const [casesCategory, setCasesCategory] = useState<number | null>(null)
  const nextId = useRef(1)
  const askLock = useRef(false)

  const text = copy[language]

  function setLanguage(value: Language) {
    setLanguageState(value)
    try {
      window.localStorage.setItem("qanun-language", value)
    } catch {
      // Ignore: the choice still applies for this visit.
    }
  }

  useEffect(() => {
    document.documentElement.lang = language
  }, [language])

  useEffect(() => {
    let cancelled = false
    async function load() {
      const results = await Promise.allSettled([
        getHealth(),
        getCategories(),
        getDocuments(),
        getArticles(),
        getCases(),
      ])
      if (cancelled) return
      const [health, categories, documents, articles, cases] = results
      const failed = results.find((result) => result.status === "rejected")
      setData({
        loading: false,
        error:
          failed && failed.status === "rejected"
            ? failed.reason instanceof Error
              ? failed.reason.message
              : String(failed.reason)
            : "",
        health: health.status === "fulfilled" ? health.value : null,
        categories: categories.status === "fulfilled" ? categories.value : [],
        documents: documents.status === "fulfilled" ? documents.value : [],
        articles: articles.status === "fulfilled" ? articles.value : [],
        cases: cases.status === "fulfilled" ? cases.value : [],
      })
    }
    void load()
    return () => {
      cancelled = true
    }
  }, [])

  const ask = useCallback(
    async (question: string) => {
      const trimmed = question.trim()
      if (trimmed.length < 2 || askLock.current) return
      askLock.current = true
      navigate("chat")
      setMessages((current) => [...current, { id: nextId.current++, role: "user", text: trimmed }])
      setAsking(true)
      try {
        const response = await askQuestion(trimmed, language)
        setMessages((current) => [...current, { id: nextId.current++, role: "assistant", response }])
      } catch (error) {
        const message = error instanceof Error ? error.message : copy[language].offline
        setMessages((current) => [...current, { id: nextId.current++, role: "error", text: message }])
      } finally {
        askLock.current = false
        setAsking(false)
      }
    },
    [language],
  )

  function openCases(categoryId: number | null) {
    setCasesCategory(categoryId)
    navigate("cases")
  }

  return (
    <div className="flex min-h-screen flex-col">
      <Header text={text} route={route} language={language} onLanguage={setLanguage} />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-16 md:px-8">
        {route === "home" ? (
          <HomePage text={text} data={data} onAsk={ask} onOpenCases={openCases} />
        ) : null}
        {route === "chat" ? (
          <ChatPage
            text={text}
            messages={messages}
            asking={asking}
            onAsk={ask}
            onClear={() => setMessages([])}
          />
        ) : null}
        {route === "cases" ? (
          <CasesPage
            text={text}
            data={data}
            category={casesCategory}
            onCategory={setCasesCategory}
            onAsk={ask}
          />
        ) : null}
      </main>
      <Footer text={text} />
    </div>
  )
}
