import { app, BrowserWindow, session, desktopCapturer, crashReporter } from 'electron'
import { autoUpdater } from 'electron-updater'
import { createWindow, createTray, registerGlobalShortcuts, cleanup } from './window'
import { registerIpc } from './ipc'
import { migrateLegacyPlaintext } from './secrets'
import { setupLogger, logError } from './logger'

// Crash reporter nativo (dumps locais; sem enviar a servidor por padrão).
crashReporter.start({ uploadToServer: false, submitURL: '', compress: true })

// Sentry opcional (opt-in via env): SENTRY_DSN definido → inicializa.
// Não bundla custo nem envia nada por padrão.
if (process.env.SENTRY_DSN) {
  import('@sentry/electron/main')
    .then((Sentry) => Sentry.init({ dsn: process.env.SENTRY_DSN }))
    .catch(() => {
      /* Sentry é opcional — falha silenciosa não derruba o app */
    })
}

// Nunca derrubar o app silenciosamente: registra em arquivo + console.
process.on('uncaughtException', (err) => logError('uncaughtException', err))
process.on('unhandledRejection', (reason) => logError('unhandledRejection', reason))

const gotLock = app.requestSingleInstanceLock()

if (!gotLock) {
  app.quit()
} else {
  app.on('second-instance', () => {
    const win = BrowserWindow.getAllWindows()[0]
    if (win) {
      win.show()
      win.focus()
    }
  })

  app.whenReady().then(() => {
    setupLogger()

    // Migra chaves antigas em texto puro para o cofre criptografado.
    migrateLegacyPlaintext()

    // Concede a tela primária + áudio do sistema (loopback).
    // Serve a dois recursos: "Ler Tela" (usa o vídeo) e "Auto-Ouvir"
    // (usa o áudio loopback p/ ouvir o interlocutor, não só o microfone).
    session.defaultSession.setDisplayMediaRequestHandler(
      (_request, callback) => {
        desktopCapturer.getSources({ types: ['screen'] }).then((sources) => {
          if (!sources.length) {
            callback({})
            return
          }
          // 'loopback' é específico do Electron no Windows (áudio do sistema).
          callback({ video: sources[0], audio: 'loopback' } as Parameters<typeof callback>[0])
        })
      },
      { useSystemPicker: false }
    )

    registerIpc()
    createWindow()
    createTray()
    registerGlobalShortcuts()

    // Auto-update: só roda no app empacotado (npm run dev não tenta atualizar).
    // O usuário deve configurar `build.publish.url` em package.json apontando
    // para o seu canal real de releases (GitHub/CDN).
    if (app.isPackaged) {
      autoUpdater.logger = {
        info: (m: unknown) => logError('autoUpdater.info', m),
        warn: (m: unknown) => logError('autoUpdater.warn', m),
        error: (m: unknown) => logError('autoUpdater.error', m),
        debug: () => undefined
      }
      autoUpdater.checkForUpdatesAndNotify().catch((e) => logError('autoUpdater', e))
    }

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow()
    })
  })
}

app.on('will-quit', cleanup)

// App vive no tray; só sai pelo menu "Encerrar".
app.on('window-all-closed', () => {})
