import { useState } from 'react'
import type { RegisterSWOptions } from 'vite-plugin-pwa/types'

export function useRegisterSW(_options?: RegisterSWOptions) {
  const needRefresh = useState(false)
  const offlineReady = useState(false)
  const updateServiceWorker = async (_reloadPage?: boolean) => {}
  return { needRefresh, offlineReady, updateServiceWorker }
}
