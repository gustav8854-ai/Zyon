import { app, BrowserWindow, screen, globalShortcut, Tray, Menu, nativeImage } from 'electron'
import { join } from 'path'
import { CH, type EventChannel } from '../shared/ipc'
import { getPref, setPref } from './settings'

let mainWindow: BrowserWindow | null = null
let tray: Tray | null = null
let edgeHoverInterval: NodeJS.Timeout | null = null

export function getMainWindow(): BrowserWindow | null {
  return mainWindow
}

export function sendToRenderer(channel: EventChannel, payload?: unknown): void {
  if (mainWindow && !mainWindow.webContents.isDestroyed()) {
    mainWindow.webContents.send(channel, payload)
  }
}

export function createWindow(): void {
  const { workArea } = screen.getPrimaryDisplay()
  const winWidth = getPref('windowWidth')

  mainWindow = new BrowserWindow({
    width: winWidth,
    height: workArea.height,
    x: workArea.x + workArea.width - winWidth,
    y: workArea.y,
    frame: false,
    transparent: true,
    resizable: false,
    movable: false,
    maximizable: false,
    fullscreenable: false,
    alwaysOnTop: true,
    hasShadow: false,
    opacity: getPref('windowOpacity'),
    backgroundColor: '#00000000',
    skipTaskbar: true, // stealth: fora da barra de tarefas (e do Alt+Tab no Windows)
    // Material nativo do Windows 11 (Mica). Em Win10/Linux/Mac é ignorado.
    backgroundMaterial: 'mica',
    show: false,
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
      webSecurity: true,
      backgroundThrottling: false
    }
  })

  mainWindow.setAlwaysOnTop(true, 'screen-saver')
  mainWindow.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true })

  if (getPref('ghostMode')) mainWindow.setContentProtection(true)
  if (getPref('clickThrough')) mainWindow.setIgnoreMouseEvents(true, { forward: true })

  if (process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }

  mainWindow.once('ready-to-show', () => mainWindow?.show())
  mainWindow.on('closed', () => {
    mainWindow = null
  })

  startEdgeHoverDetection()
}

function startEdgeHoverDetection(): void {
  if (edgeHoverInterval) clearInterval(edgeHoverInterval)
  edgeHoverInterval = setInterval(() => {
    if (!mainWindow || !getPref('edgeHover')) return
    const { workArea } = screen.getPrimaryDisplay()
    const cursor = screen.getCursorScreenPoint()
    const threshold = getPref('edgeThreshold')
    if (cursor.x >= workArea.x + workArea.width - threshold && !mainWindow.isVisible()) {
      mainWindow.show()
      mainWindow.focus()
    }
  }, 200)
}

export function toggleWindow(): void {
  if (!mainWindow) {
    createWindow()
    return
  }
  if (mainWindow.isVisible() && mainWindow.isFocused()) {
    mainWindow.hide()
  } else {
    mainWindow.show()
    mainWindow.focus()
  }
}

export function setOpacity(value: number): void {
  const v = Math.max(0.08, Math.min(1, value))
  setPref('windowOpacity', v)
  mainWindow?.setOpacity(v)
  sendToRenderer(CH.opacityChanged, v)
  if (tray) tray.setContextMenu(buildTrayMenu())
}

export function setGhost(enabled: boolean): void {
  setPref('ghostMode', enabled)
  mainWindow?.setContentProtection(enabled)
  sendToRenderer(CH.ghostModeChanged, enabled)
  if (tray) tray.setContextMenu(buildTrayMenu())
}

// Click-through: cliques atravessam o painel (overlay não-intrusivo).
// forward:true mantém mousemove p/ o renderer, mas a janela não captura clique.
export function setClickThrough(enabled: boolean): void {
  setPref('clickThrough', enabled)
  mainWindow?.setIgnoreMouseEvents(enabled, { forward: true })
  sendToRenderer(CH.clickThroughChanged, enabled)
  if (tray) tray.setContextMenu(buildTrayMenu())
}

// Pânico: esconde o painel imediatamente (não alterna — sempre esconde).
export function panicHide(): void {
  mainWindow?.hide()
}

export const windowControls = {
  hide: () => mainWindow?.hide(),
  minimize: () => mainWindow?.minimize(),
  show: () => {
    mainWindow?.show()
    mainWindow?.focus()
  },
  setAlwaysOnTop: (v: boolean) => {
    setPref('alwaysOnTop', v)
    mainWindow?.setAlwaysOnTop(v, 'screen-saver')
  }
}

function makeTrayIcon() {
  const img = nativeImage.createFromPath(join(app.getAppPath(), 'resources', 'icon.png'))
  return img.isEmpty() ? nativeImage.createEmpty() : img.resize({ width: 18, height: 18 })
}

function buildTrayMenu(): Menu {
  const opacity = getPref('windowOpacity')
  return Menu.buildFromTemplate([
    { label: 'Zyon Copilot', enabled: false },
    { type: 'separator' },
    {
      label: mainWindow?.isVisible() ? 'Ocultar painel' : 'Mostrar painel',
      accelerator: 'CommandOrControl+Shift+Z',
      click: toggleWindow
    },
    {
      label: 'Modo Fantasma (invisível em screen share)',
      type: 'checkbox',
      checked: getPref('ghostMode'),
      click: (item) => setGhost(item.checked)
    },
    {
      label: 'Click-through (cliques atravessam)',
      type: 'checkbox',
      checked: getPref('clickThrough'),
      accelerator: 'CommandOrControl+Shift+X',
      click: (item) => setClickThrough(item.checked)
    },
    {
      label: 'Esconder agora (pânico)',
      accelerator: 'CommandOrControl+Shift+H',
      click: panicHide
    },
    {
      label: 'Opacidade',
      submenu: [25, 50, 75, 100].map((v) => ({
        label: `${v}%`,
        type: 'radio' as const,
        checked: Math.round(opacity * 100) === v,
        click: () => setOpacity(v / 100)
      }))
    },
    { type: 'separator' },
    {
      label: 'Encerrar Zyon Copilot',
      click: () => app.quit()
    }
  ])
}

export function createTray(): void {
  tray = new Tray(makeTrayIcon())
  tray.setToolTip('Zyon Copilot — Ctrl+Shift+Z')
  tray.setContextMenu(buildTrayMenu())
  tray.on('click', toggleWindow)
  tray.on('right-click', () => {
    tray?.setContextMenu(buildTrayMenu())
    tray?.popUpContextMenu()
  })
}

export function registerGlobalShortcuts(): void {
  globalShortcut.register('CommandOrControl+Shift+Z', toggleWindow)
  globalShortcut.register('CommandOrControl+Shift+G', () => setGhost(!getPref('ghostMode')))
  globalShortcut.register('CommandOrControl+Shift+-', () =>
    setOpacity(getPref('windowOpacity') - 0.1)
  )
  globalShortcut.register('CommandOrControl+Shift+=', () =>
    setOpacity(getPref('windowOpacity') + 0.1)
  )
  globalShortcut.register('CommandOrControl+Shift+X', () =>
    setClickThrough(!getPref('clickThrough'))
  )
  globalShortcut.register('CommandOrControl+Shift+H', panicHide)
}

export function cleanup(): void {
  globalShortcut.unregisterAll()
  if (edgeHoverInterval) clearInterval(edgeHoverInterval)
}
