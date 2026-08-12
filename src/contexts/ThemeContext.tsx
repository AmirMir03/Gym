import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react'

type Theme = 'light' | 'dark'

interface ThemeContextValue {
  theme: Theme
  toggleTheme: () => void
  setTheme: (t: Theme) => void
}

const ThemeContext = createContext<ThemeContextValue | null>(null)

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<Theme>('dark')
  const [ready, setReady] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        if (!window.gymApi) {
          throw new Error(
            'ارتباط با هسته برنامه برقرار نشد. لطفاً برنامه را ببندید و دوباره نصب/اجرا کنید.',
          )
        }
        const settings = await window.gymApi.getSettings()
        if (!cancelled) setThemeState(settings.theme)
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : 'خطای ناشناخته')
      } finally {
        if (!cancelled) setReady(true)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    const root = document.documentElement
    root.classList.toggle('dark', theme === 'dark')
    root.dataset.theme = theme
  }, [theme])

  const setTheme = useCallback((t: Theme) => {
    setThemeState(t)
    void window.gymApi?.setSetting('theme', t)
  }, [])

  const toggleTheme = useCallback(() => {
    setTheme(theme === 'dark' ? 'light' : 'dark')
  }, [setTheme, theme])

  if (!ready) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-ink-950 text-brand-400">
        در حال بارگذاری...
      </div>
    )
  }

  if (error && !window.gymApi) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-ink-950 px-6 text-center text-red-300">
        {error}
      </div>
    )
  }

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  )
}

export function useTheme() {
  const ctx = useContext(ThemeContext)
  if (!ctx) throw new Error('useTheme must be used inside ThemeProvider')
  return ctx
}
