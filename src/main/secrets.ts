import { safeStorage } from 'electron'
import Store from 'electron-store'

export type SecretName =
  | 'claudeApiKey'
  | 'deepgramApiKey'
  | 'elevenLabsApiKey'
  | 'resumeText'
  | 'jobDescriptionText'
const SECRET_NAMES: SecretName[] = ['claudeApiKey', 'deepgramApiKey', 'elevenLabsApiKey']

// Cofre separado: guarda só o ciphertext (base64) criptografado pelo SO.
const vault = new Store<Record<string, string>>({ name: 'secrets' })

export function getSecret(name: SecretName): string {
  const b64 = vault.get(name)
  if (!b64) return ''
  try {
    if (!safeStorage.isEncryptionAvailable()) return ''
    return safeStorage.decryptString(Buffer.from(b64, 'base64'))
  } catch {
    return ''
  }
}

export function setSecret(name: SecretName, value: string): boolean {
  const v = (value ?? '').trim()
  if (!v) {
    vault.delete(name)
    return true
  }
  if (!safeStorage.isEncryptionAvailable()) return false
  vault.set(name, safeStorage.encryptString(v).toString('base64'))
  return true
}

export function hasSecret(name: SecretName): boolean {
  return getSecret(name).length > 0
}

// Builds anteriores guardavam a chave em TEXTO PURO no store padrão ('config').
// Move para o cofre criptografado e apaga o texto puro.
export function migrateLegacyPlaintext(): void {
  const legacy = new Store<Record<string, unknown>>()
  for (const name of SECRET_NAMES) {
    const val = legacy.get(name)
    if (typeof val === 'string' && val.trim()) {
      setSecret(name, val)
      legacy.delete(name)
    }
  }
}
