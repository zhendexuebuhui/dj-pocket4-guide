import { RefreshCw, X } from 'lucide-react'
import type { PwaUpdateState } from '../../hooks/usePwaUpdate'

export function PwaUpdateBanner({ pwa }: { pwa: PwaUpdateState }) {
  if (!pwa.showBanner) return null

  return (
    <div className="pointer-events-none fixed inset-x-0 top-[calc(4.5rem+env(safe-area-inset-top,0px))] z-30 px-3">
      <section
        role="status"
        aria-live="polite"
        aria-label="版本更新提示"
        className="glass pointer-events-auto mx-auto flex max-w-md items-center gap-2 rounded-2xl border border-rec/35 py-2 pr-1.5 pl-3.5 text-sm font-bold text-primary shadow-lg"
      >
        <RefreshCw
          size={16}
          className={`shrink-0 text-rec-label ${pwa.updating ? 'animate-spin' : ''}`}
          aria-hidden="true"
        />
        <p className="flex-1 text-balance">发现新版本，离线素材已就绪</p>
        <button
          type="button"
          disabled={pwa.updating}
          onClick={() => void pwa.applyUpdate()}
          className="flex min-h-10 shrink-0 items-center rounded-full bg-rec px-3.5 text-sm font-bold text-ink active:scale-95 disabled:opacity-60"
        >
          {pwa.updating ? '更新中…' : '立即更新'}
        </button>
        <button
          type="button"
          aria-label="稍后更新"
          className="flex min-h-10 min-w-10 shrink-0 items-center justify-center rounded-full text-secondary hover:bg-elevated"
          onClick={pwa.dismissBanner}
        >
          <X size={18} aria-hidden="true" />
        </button>
      </section>
    </div>
  )
}

export function PwaVersionFooter({ pwa }: { pwa: PwaUpdateState }) {
  const defaultStatus = pwa.offlineReady ? '离线缓存已就绪' : '支持离线使用'
  return (
    <footer className="mt-10 flex flex-wrap items-center justify-between gap-2 border-t border-subtle pt-4 text-xs text-secondary">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-mono-tech font-bold text-primary">v{pwa.appVersion}</span>
        <span aria-hidden="true">·</span>
        <span aria-live="polite">{pwa.statusMessage ?? defaultStatus}</span>
      </div>
      {pwa.needRefresh ? (
        <button
          type="button"
          disabled={pwa.updating}
          onClick={() => void pwa.applyUpdate()}
          className="flex min-h-10 items-center gap-1.5 rounded-full bg-rec px-3.5 text-xs font-bold text-ink active:scale-95 disabled:opacity-60"
        >
          <RefreshCw size={13} className={pwa.updating ? 'animate-spin' : undefined} aria-hidden="true" />
          {pwa.updating ? '正在更新…' : '立即更新'}
        </button>
      ) : (
        <button
          type="button"
          disabled={pwa.checking}
          onClick={() => void pwa.checkForUpdate()}
          className="flex min-h-10 items-center gap-1.5 rounded-full border border-strong px-3.5 text-xs font-semibold text-secondary hover:bg-elevated hover:text-primary disabled:opacity-60"
        >
          <RefreshCw size={13} className={pwa.checking ? 'animate-spin' : undefined} aria-hidden="true" />
          {pwa.checking ? '检查中…' : '检查更新'}
        </button>
      )}
    </footer>
  )
}
