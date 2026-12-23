export type Theme = 'system' | 'light' | 'dark'
const KEY = 'sandwichbank-theme'
const media = matchMedia('(prefers-color-scheme: dark)')
export const getTheme = () => (localStorage.getItem(KEY) as Theme | null) ?? 'system'
const apply = () => {
  const t = getTheme()
  document.documentElement.dataset.theme = t === 'system' ? (media.matches ? 'dark' : 'light') : t
}
export const setTheme = (t: Theme) => { localStorage.setItem(KEY, t); apply() }
export const initTheme = () => { apply(); media.addEventListener('change', apply) }
