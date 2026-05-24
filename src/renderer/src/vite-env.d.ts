/// <reference types="vite/client" />

import type { ZyonBridge } from '../../shared/ipc'

declare global {
  interface Window {
    electron: ZyonBridge
  }
}

export {}
