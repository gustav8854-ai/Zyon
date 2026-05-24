import Store from 'electron-store'
import { ContextModeSchema, type ContextMode } from '../shared/ipc'

export interface Prefs {
  ghostMode: boolean
  windowOpacity: number
  alwaysOnTop: boolean
  edgeHover: boolean
  edgeThreshold: number
  windowWidth: number
  clickThrough: boolean
  autoListen: boolean
  autoScreen: boolean
  ttsEnabled: boolean
  contextMode: ContextMode
}

const defaults: Prefs = {
  ghostMode: false,
  windowOpacity: 1,
  alwaysOnTop: true,
  edgeHover: true,
  edgeThreshold: 5,
  windowWidth: 380,
  clickThrough: false,
  autoListen: false,
  autoScreen: false,
  ttsEnabled: false,
  contextMode: 'general'
}

// Store padrão ('config'): mesmas prefs dos builds anteriores (não-secretas).
const store = new Store<Record<string, unknown>>()

export function getPref<K extends keyof Prefs>(key: K): Prefs[K] {
  const raw = store.get(key as string, defaults[key])
  if (key === 'contextMode') {
    const parsed = ContextModeSchema.safeParse(raw)
    return (parsed.success ? parsed.data : defaults.contextMode) as Prefs[K]
  }
  return raw as Prefs[K]
}

export function setPref<K extends keyof Prefs>(key: K, value: Prefs[K]): void {
  store.set(key as string, value)
}

export function getRawSetting(key: string): unknown {
  return store.get(key)
}

export function setRawSetting(key: string, value: unknown): void {
  store.set(key, value)
}
