import type { Copy, Language } from "../lib/copy"
import type { Route } from "../lib/router"
import { cn } from "../lib/utils"

const languageLabels: Record<Language, string> = { kk: "ҚАЗ", ru: "РУС", en: "ENG" }

export function Logo() {
  return (
    <a href="#/" className="flex items-center gap-3" aria-label="QANUN AI">
      <span className="grid size-10 place-items-center rounded-xl bg-pine text-paper">
        {/* Simple balance mark, drawn for this project. */}
        <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
          <path d="M12 3v17M7 20h10M5 7h14" strokeLinecap="round" />
          <path d="M5 7l-3 6a3 3 0 0 0 6 0L5 7zM19 7l-3 6a3 3 0 0 0 6 0l-3-6z" strokeLinejoin="round" />
        </svg>
      </span>
      <span className="leading-none">
        <span className="block font-serif text-2xl tracking-tight text-pine">QANUN AI</span>
        <span className="block text-[0.65rem] font-semibold uppercase tracking-[0.24em] text-brass">ORTAQ 2026</span>
      </span>
    </a>
  )
}

export function Header({
  text,
  route,
  language,
  onLanguage,
}: {
  text: Copy
  route: Route
  language: Language
  onLanguage: (value: Language) => void
}) {
  const links: { route: Route; href: string; label: string }[] = [
    { route: "home", href: "#/", label: text.nav.home },
    { route: "chat", href: "#/chat", label: text.nav.chat },
    { route: "cases", href: "#/cases", label: text.nav.cases },
  ]
  return (
    <header className="sticky top-0 z-20 border-b border-line/80 bg-paper/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-3 px-4 py-3 md:px-8">
        <Logo />
        <div className="order-3 flex w-full items-center gap-1 overflow-x-auto md:order-2 md:w-auto">
          {links.map((link) => (
            <a
              key={link.route}
              href={link.href}
              aria-current={route === link.route ? "page" : undefined}
              className={cn(
                "whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brass",
                route === link.route ? "bg-pine text-paper" : "text-ink/75 hover:bg-line/60",
              )}
            >
              {link.label}
            </a>
          ))}
        </div>
        <div className="order-2 flex rounded-full border border-line bg-card p-1 md:order-3" role="group" aria-label="Тіл / Язык / Language">
          {(["kk", "ru", "en"] as const).map((item) => (
            <button
              key={item}
              type="button"
              aria-pressed={language === item}
              className={cn(
                "rounded-full px-3 py-1 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brass",
                language === item ? "bg-pine text-paper" : "text-ink/70",
              )}
              onClick={() => onLanguage(item)}
            >
              {languageLabels[item]}
            </button>
          ))}
        </div>
      </div>
    </header>
  )
}

export function Footer({ text }: { text: Copy }) {
  return (
    <footer className="border-t border-line bg-pine text-paper">
      <div className="mx-auto grid max-w-6xl gap-4 px-4 py-8 text-sm md:grid-cols-2 md:px-8">
        <div>
          <p className="font-serif text-xl">QANUN AI · ORTAQ 2026</p>
          <p className="mt-2 text-paper/75">{text.footer}</p>
        </div>
        <p className="text-paper/75 md:text-right">{text.disclaimer}</p>
      </div>
    </footer>
  )
}
