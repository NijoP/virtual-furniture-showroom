import { useEffect, useRef, useState } from 'react'
import { ClipboardList, Footprints, Orbit, Sparkles } from 'lucide-react'
import { byId, inr, SAMPLE_NOTE, VIEWS } from '../data/catalog'
import type { ViewId } from '../data/catalog'
import type { Mode } from '../scene/Showroom'
import { FOCUS, GLASS, LABEL } from './Drawer'
import { Inspector } from './Inspector'
import { QuotePanel } from './QuotePanel'
import type { QuoteLine } from './QuotePanel'
import { StylistPanel } from './StylistPanel'
import type { Pick } from './StylistPanel'

type Panel = 'quote' | 'stylist' | null

const MODES = [{ id: 'orbit', label: 'Orbit', Icon: Orbit }, { id: 'walk', label: 'Walk', Icon: Footprints }] as const

/** Name and price beside the pointer; flips left near the right edge so it stays on screen. */
function HoverTag({ hover, drawerOpen }: { hover: { id: string; x: number; y: number }; drawerOpen: boolean }) {
  const item = byId(hover.id)
  const width = window.innerWidth
  if (!item || (drawerOpen && hover.x > width - 400)) return null
  const flip = hover.x > width - (drawerOpen ? 720 : 340)
  return (
    <div className="absolute z-10 max-w-80 rounded-full border border-white/60 bg-plaster/85 px-3 py-1.5 text-xs font-medium shadow-md shadow-teak/10 backdrop-blur-md [@media(pointer:coarse)]:hidden"
      style={{ top: Math.max(8, hover.y - 44), ...(flip ? { right: width - hover.x + 14 } : { left: hover.x + 14 }) }}>
      {item.name} · {inr(item.price)}
    </div>
  )
}

export function Hud(props: {
  entered: boolean; onEnter(): void
  view: ViewId; onView(v: ViewId): void
  mode: Mode; onMode(m: Mode): void
  hover: { id: string; x: number; y: number } | null
  selectedId: string | null; onSelect(id: string | null): void
  swatches: Record<string, string>; onSwatch(id: string, hex: string): void
}) {
  const { selectedId, swatches, onSelect, onSwatch } = props
  const [lines, setLines] = useState<QuoteLine[]>([])
  const [panel, setPanel] = useState<Panel>(null)
  const [lastSelected, setLastSelected] = useState(selectedId)

  // Keep the active pill visible in the scrolling dock.
  const dock = useRef<HTMLElement>(null)
  useEffect(() => {
    dock.current?.querySelector('[aria-current]')?.scrollIntoView({ inline: 'center', block: 'nearest' })
  }, [props.view, props.entered])

  // Picking a piece in the 3D room replaces whichever panel is open.
  if (lastSelected !== selectedId) {
    setLastSelected(selectedId)
    if (selectedId) setPanel(null)
  }

  const add = (picks: Pick[]) => setLines((prev) => picks.reduce<QuoteLine[]>((acc, p) =>
    acc.some((l) => l.id === p.id && l.hex === p.hex)
      ? acc.map((l) => (l.id === p.id && l.hex === p.hex ? { ...l, qty: l.qty + 1 } : l))
      : [...acc, { ...p, qty: 1 }], prev))
  const setQty = (line: QuoteLine, qty: number) => setLines((prev) =>
    prev.map((l) => (l.id === line.id && l.hex === line.hex ? { ...l, qty } : l)).filter((l) => l.qty > 0))
  const apply = (picks: Pick[]) => {
    picks.forEach((p) => onSwatch(p.id, p.hex))
    setPanel(null)
    if (picks[0]) onSelect(picks[0].id)
  }
  const toggle = (p: Panel) => setPanel((cur) => (cur === p ? null : p))

  if (!props.entered) {
    return (
      <div className="pointer-events-none absolute inset-0 z-10 font-sans text-teak">
        <div className="pointer-events-auto absolute inset-0 flex overflow-y-auto bg-plaster/80 p-6 backdrop-blur-[3px]">
          <main className="m-auto flex max-w-xl flex-col items-center text-center">
            <p className={LABEL}>A concept by Tusk Innovations</p>
            <h1 className="mt-5 text-balance font-serif text-5xl font-medium leading-none sm:text-7xl">The Digital Showroom</h1>
            <p className="mt-5 max-w-sm text-base leading-relaxed text-teak/85">A walk-through 3D flagship showroom concept for Red Cotton by Geosam</p>
            <button type="button" onClick={props.onEnter}
              className={`mt-9 min-h-13 rounded-full bg-rust px-9 text-sm font-medium text-plaster transition-colors hover:bg-teak ${FOCUS}`}>Enter 3D Showroom</button>
            <p className="mt-9 max-w-xs text-xs leading-relaxed text-teak/75">{SAMPLE_NOTE}</p>
          </main>
        </div>
      </div>
    )
  }

  const item = selectedId ? byId(selectedId) : undefined
  const hex = item ? swatches[item.id] ?? item.swatches[0].hex : ''
  const count = lines.reduce((n, l) => n + l.qty, 0)
  const action = (open: boolean) => `${GLASS} ${FOCUS} relative flex h-[46px] min-w-[46px] items-center justify-center gap-2 rounded-full text-[13px] font-medium transition-colors lg:px-4 ${open ? 'border-teak' : 'hover:bg-sand'}`

  return (
    <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden font-sans text-teak">
      <div className="absolute inset-x-3 top-3 flex items-start justify-between gap-2 md:inset-x-4 md:top-4">
        <div className={`${GLASS} min-w-0 rounded-xl px-3 py-2 md:px-4`}>
          <p className="font-serif text-base font-medium leading-tight md:text-xl">Virtual Showroom</p>
          <p className="text-[11px] font-medium text-rust md:text-xs">Red Cotton Concept</p>
          <p className="mt-0.5 text-[10px] leading-snug text-teak/70">Sample catalogue · concept by Tusk Innovations</p>
        </div>
        <div className="flex shrink-0 gap-1 md:gap-2">
          <div role="group" aria-label="Movement mode" className={`${GLASS} flex overflow-hidden rounded-full`}>
            {MODES.map(({ id, label, Icon }) => (
              <button key={id} type="button" aria-label={label} title={label} aria-pressed={props.mode === id} onClick={() => props.onMode(id)}
                className={`flex h-11 min-w-11 items-center justify-center gap-2 rounded-full text-[13px] font-medium transition-colors lg:px-4 ${FOCUS} ${props.mode === id ? 'bg-teak text-plaster' : 'hover:bg-sand'}`}>
                <Icon size={17} strokeWidth={1.5} aria-hidden /><span className="hidden lg:inline">{label}</span>
              </button>
            ))}
          </div>
          <button type="button" title="Quote" aria-label={`Quote, ${count} items`} aria-expanded={panel === 'quote'} onClick={() => toggle('quote')} className={action(panel === 'quote')}>
            <ClipboardList size={17} strokeWidth={1.5} aria-hidden /><span className="hidden lg:inline">Quote</span>
            {count > 0 && <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-rust px-1 text-[11px] tabular-nums text-plaster">{count}</span>}
          </button>
          <button type="button" title="AI Room Stylist" aria-label="AI Room Stylist" aria-expanded={panel === 'stylist'} onClick={() => toggle('stylist')} className={action(panel === 'stylist')}>
            <Sparkles size={17} strokeWidth={1.5} aria-hidden /><span className="hidden lg:inline">AI Room Stylist</span>
          </button>
        </div>
      </div>

      <div className="absolute inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] flex flex-col items-center gap-2">
        <nav ref={dock} aria-label="Showroom zones" className={`${GLASS} flex max-w-full snap-x overflow-x-auto overscroll-x-contain rounded-full p-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden`}>
          {VIEWS.map((v) => (
            <button key={v.id} type="button" aria-current={props.view === v.id ? 'true' : undefined} onClick={() => { setPanel(null); props.onView(v.id) }}
              className={`min-h-11 shrink-0 snap-center rounded-full px-4 text-[13px] font-medium transition-colors ${FOCUS} ${props.view === v.id ? 'bg-teak text-plaster' : 'hover:bg-sand'}`}>{v.label}</button>
          ))}
        </nav>
        <p className="rounded-full bg-plaster/80 px-3 py-1 text-center text-[11px] text-teak/80">
          <span className="[@media(pointer:coarse)]:hidden">Drag to orbit · scroll to zoom · WASD in Walk mode · click a piece</span>
          <span className="hidden [@media(pointer:coarse)]:inline">Drag to look · pinch to zoom · tap a piece</span>
        </p>
      </div>

      {props.hover && <HoverTag hover={props.hover} drawerOpen={panel !== null || item !== undefined} />}

      {panel === 'quote' && <QuotePanel lines={lines} onQty={setQty} onClose={() => setPanel(null)} />}
      {panel === 'stylist' && <StylistPanel onApply={apply} onAdd={add} onClose={() => setPanel(null)} />}
      {panel === null && item && (
        <Inspector item={item} hex={hex} inQuote={lines.reduce((n, l) => (l.id === item.id ? n + l.qty : n), 0)}
          onClose={() => onSelect(null)} onSelect={onSelect} onSwatch={onSwatch} onAdd={() => add([{ id: item.id, hex }])} />
      )}
    </div>
  )
}
