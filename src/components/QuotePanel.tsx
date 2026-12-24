import { MessageCircle, Minus, Plus, Trash2 } from 'lucide-react'
import { byId, inr, SAMPLE_NOTE } from '../data/catalog'
import { Dot, Drawer, FOCUS, PRIMARY, waLink } from './Drawer'

export interface QuoteLine { id: string; hex: string; qty: number }

const ICON_BTN = `grid size-11 place-items-center rounded-full hover:bg-sand ${FOCUS}`

/** onQty with 0 removes the line. */
export function QuotePanel(props: { lines: QuoteLine[]; onQty(line: QuoteLine, qty: number): void; onClose(): void }) {
  const rows = props.lines.flatMap((line) => {
    const item = byId(line.id)
    return item ? [{ line, item, swatch: item.swatches.find((s) => s.hex === line.hex)?.name ?? 'Custom finish' }] : []
  })
  const total = rows.reduce((n, r) => n + r.item.price * r.line.qty, 0)
  const message = 'Hi, I would like a custom quote for:\n' + rows.map((r) => `- ${r.line.qty} x ${r.item.name} (${r.swatch})`).join('\n')

  return (
    <Drawer label="Your selection" title="Room Quote" onClose={props.onClose}
      footer={rows.length > 0 && (
        <>
          <p className="mb-3 flex items-baseline justify-between gap-3">
            <span className="text-sm text-teak/70">Total sample estimate</span>
            <span className="text-xl font-medium tabular-nums">{inr(total)}</span>
          </p>
          <a href={waLink(message)} target="_blank" rel="noopener noreferrer" className={`${PRIMARY} text-center`}>
            <MessageCircle size={16} className="shrink-0" aria-hidden />Request Custom Quote on WhatsApp
          </a>
          <p className="mt-1.5 text-center text-xs text-teak/70">Demo line: goes to Tusk Innovations</p>
        </>
      )}>
      {rows.length === 0 && <p className="text-sm leading-relaxed text-teak/85">Nothing here yet. Select a piece in the room, choose a finish, and add it to your quote.</p>}
      <ul className="divide-y divide-teak/10">
        {rows.map(({ line, item, swatch }) => (
          <li key={line.id + line.hex} className="py-3 first:pt-0">
            <div className="flex items-baseline justify-between gap-3">
              <span className="text-sm font-medium">{item.name}</span>
              <span className="text-sm tabular-nums">{inr(item.price * line.qty)}</span>
            </div>
            <div className="mt-1 flex items-center justify-between gap-2">
              <span className="flex items-center gap-2 text-[13px] text-teak/70"><Dot hex={line.hex} />{swatch}</span>
              <span className="flex items-center">
                <button type="button" className={`${ICON_BTN} disabled:cursor-default disabled:opacity-30`} disabled={line.qty === 1} aria-label={`One fewer ${item.name}`} onClick={() => props.onQty(line, line.qty - 1)}><Minus size={15} aria-hidden /></button>
                <span className="min-w-6 text-center text-sm tabular-nums">{line.qty}</span>
                <button type="button" className={ICON_BTN} aria-label={`One more ${item.name}`} onClick={() => props.onQty(line, line.qty + 1)}><Plus size={15} aria-hidden /></button>
                <button type="button" className={ICON_BTN} aria-label={`Remove ${item.name}, ${swatch}`} onClick={() => props.onQty(line, 0)}><Trash2 size={15} strokeWidth={1.5} aria-hidden /></button>
              </span>
            </div>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-xs leading-relaxed text-teak/70">{SAMPLE_NOTE}</p>
    </Drawer>
  )
}
