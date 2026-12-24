import type { ReactNode } from 'react'
import { X } from 'lucide-react'
import { WHATSAPP } from '../data/catalog'

export const LABEL = 'text-[11px] font-medium uppercase tracking-[0.14em] text-teak/70'
export const GLASS = 'pointer-events-auto border border-teak/10 bg-plaster/85 backdrop-blur-md'
export const FOCUS = 'cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rust'
export const PRIMARY = `flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-rust px-5 text-sm font-medium text-plaster transition-colors hover:bg-teak ${FOCUS}`
export const SECONDARY = `flex min-h-11 w-full items-center justify-center gap-2 rounded-full border border-teak/25 px-4 text-sm font-medium transition-colors hover:bg-sand ${FOCUS}`

export const waLink = (message: string) => `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(message)}`

/** Side panel on desktop, bottom sheet on phones. */
export function Drawer(props: { label: string; title: string; onClose(): void; footer?: ReactNode; children: ReactNode }) {
  return (
    <section aria-label={props.title}
      className={`pointer-events-auto absolute inset-x-0 bottom-0 z-20 flex max-h-[60dvh] flex-col rounded-t-2xl border border-white/60 bg-plaster/80 shadow-xl shadow-teak/15 backdrop-blur-xl backdrop-saturate-150 md:inset-x-auto md:bottom-auto md:right-4 md:top-24 md:max-h-[calc(100dvh-14rem)] md:w-[380px] md:rounded-2xl`}>
      <header className="flex items-start justify-between gap-3 border-b border-teak/10 py-3 pl-5 pr-3">
        <div className="min-w-0 pt-1">
          <p className={LABEL}>{props.label}</p>
          <h2 className="mt-1 font-serif text-2xl font-medium leading-tight">{props.title}</h2>
        </div>
        <button type="button" onClick={props.onClose} aria-label="Close panel"
          className={`grid size-11 shrink-0 place-items-center rounded-full transition-colors hover:bg-sand ${FOCUS}`}>
          <X size={18} strokeWidth={1.5} aria-hidden />
        </button>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-4">{props.children}</div>
      {props.footer && <footer className="border-t border-teak/10 px-5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">{props.footer}</footer>}
    </section>
  )
}

export function Dot({ hex, size = 'size-4' }: { hex: string; size?: string }) {
  return <span aria-hidden className={`${size} shrink-0 rounded-full border border-teak/20`} style={{ backgroundColor: hex }} />
}
