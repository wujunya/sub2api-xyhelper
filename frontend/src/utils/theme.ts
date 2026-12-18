export type DefaultTheme = 'system' | 'light' | 'dark'

const THEME_STORAGE_KEY = 'theme'
const DEFAULT_THEME_SEEN_KEY = 'theme_default_seen'
export const THEME_CHANGED_EVENT = 'sub2api:theme-changed'

export function normalizeDefaultTheme(value?: string | null): DefaultTheme {
  if (value === 'light' || value === 'dark' || value === 'system') {
    return value
  }
  return 'system'
}

export function getConfiguredDefaultTheme(): DefaultTheme | undefined {
  if (typeof window === 'undefined') return undefined
  const raw = window.__APP_CONFIG__?.default_theme
  if (raw === undefined || raw === null) return undefined
  return normalizeDefaultTheme(raw)
}

/**
 * If the administrator changed the site-wide default_theme since this browser
 * last saw it, clear the previous manual override so existing visitors also
 * receive the new default theme once (they can still toggle manually again).
 */
export function syncDefaultThemeVersion(defaultTheme?: DefaultTheme): DefaultTheme {
  const configured = defaultTheme ?? getConfiguredDefaultTheme()
  if (typeof window !== 'undefined' && configured !== undefined) {
    try {
      const seen = localStorage.getItem(DEFAULT_THEME_SEEN_KEY)
      if (seen !== configured) {
        if (seen !== null || configured !== 'system') {
          localStorage.removeItem(THEME_STORAGE_KEY)
        }
        localStorage.setItem(DEFAULT_THEME_SEEN_KEY, configured)
      }
    } catch {
      // Ignore storage access errors in restricted browsing contexts.
    }
    return configured
  }
  if (typeof window !== 'undefined') {
    try {
      const seen = localStorage.getItem(DEFAULT_THEME_SEEN_KEY)
      if (seen === 'light' || seen === 'dark' || seen === 'system') {
        return seen
      }
    } catch {
      // Ignore storage access errors.
    }
  }
  return 'system'
}

export function resolveShouldUseDark(defaultTheme?: DefaultTheme): boolean {
  if (typeof window === 'undefined') return false
  const fallback = syncDefaultThemeVersion(defaultTheme)
  let savedTheme: string | null = null
  try {
    savedTheme = localStorage.getItem(THEME_STORAGE_KEY)
  } catch {
    savedTheme = null
  }
  if (savedTheme === 'dark') return true
  if (savedTheme === 'light') return false

  if (fallback === 'dark') return true
  if (fallback === 'light') return false
  return window.matchMedia('(prefers-color-scheme: dark)').matches
}

export function applyThemeClass(defaultTheme?: DefaultTheme, options?: { resetUserOverride?: boolean }): boolean {
  if (typeof window !== 'undefined' && options?.resetUserOverride) {
    try {
      localStorage.removeItem(THEME_STORAGE_KEY)
    } catch {
      // Ignore storage access errors.
    }
  }
  const shouldUseDark = resolveShouldUseDark(defaultTheme)
  if (typeof document !== 'undefined') {
    document.documentElement.classList.toggle('dark', shouldUseDark)
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(THEME_CHANGED_EVENT, { detail: { isDark: shouldUseDark } }))
  }
  return shouldUseDark
}
