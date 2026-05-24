import { app } from 'electron'
import { appendFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'

let logFile: string | null = null

export function setupLogger(): void {
  try {
    const dir = app.getPath('logs')
    mkdirSync(dir, { recursive: true })
    logFile = join(dir, 'zyon.log')
  } catch {
    /* sem acesso a disco: cai pro console */
  }
}

export function logError(label: string, err: unknown): void {
  const detail = err instanceof Error ? (err.stack ?? err.message) : String(err)
  const line = `[${new Date().toISOString()}] ${label}: ${detail}\n`
  console.error(line)
  if (logFile) {
    try {
      appendFileSync(logFile, line)
    } catch {
      /* falha silenciosa — não derruba o app por causa de log */
    }
  }
}
