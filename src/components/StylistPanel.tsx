import { useState } from 'react'
import { byId, CATALOG } from '../data/catalog'
import type { Item, Swatch } from '../data/catalog'
import { Dot, Drawer, FOCUS, LABEL, PRIMARY, SECONDARY } from './Drawer'

export interface Pick { id: string; hex: string }
interface Piece { item: Item; swatch: Swatch }
interface Bundle { title: string; reason: string; pieces: Piece[] }

function piece(id: string, swatchName?: string): Piece[] {
  const item = byId(id)
  if (!item) return []
  return [{ item, swatch: item.swatches.find((s) => s.name === swatchName) ?? item.swatches[0] }]
}

const LOOKS: Bundle[] = [
  { title: 'Warm & earthy', reason: 'Oat boucle keeps the seating quiet, so the terracotta curtains and natural jute can bring the warmth.',
    pieces: [...piece('sofa', 'Oat boucle'), ...piece('curtain', 'Terracotta'), ...piece('juteRug', 'Natural'), ...piece('cushions', 'Terracotta')] },
  { title: 'Calm & light', reason: 'Ivory sheers let the daylight through, and the pale chair, sage rug and blush cushions stay soft beside them.',
    pieces: [...piece('loungeChair', 'Oat boucle'), ...piece('sheer', 'Ivory'), ...piece('woolRug', 'Sage'), ...piece('cushions', 'Blush')] },
  { title: 'Bold & colourful', reason: 'A teal sofa and mustard curtains contrast strongly, and the ivory rug gives the eye somewhere to rest.',
    pieces: [...piece('sofa', 'Teal velvet'), ...piece('curtain', 'Mustard'), ...piece('woolRug', 'Ivory & rust'), ...piece('cushions', 'Marigold')] },
  { title: 'Restful bedroom', reason: 'Lined forest curtains keep the light out for sleep, while the oat bed, light oak and sage rug stay quiet around them.',
    pieces: [...piece('bed', 'Oat boucle'), ...piece('nightstand', 'Light oak'), ...piece('curtain', 'Forest'), ...piece('woolRug', 'Sage'), ...piece('cushions', 'Blush')] },
]

const OFFERS: Bundle[] = CATALOG.filter((i) => i.stockStatus === 'Slow-Moving Special Offer').flatMap((item) => {
  const partner = item.pairingIds.map(byId).find((i) => i !== undefined)
  if (!partner) return []
  return [{ title: `${item.name} + ${partner.name}`, reason: `The ${item.name} is a special-offer piece, and the ${partner.name} is one of its suggested pairings.`,
    pieces: [...piece(item.id), ...piece(partner.id)] }]
})

const OFFER_CHIP = 'Show me bundle offers'
const CHIPS = [...LOOKS.map((l) => l.title), OFFER_CHIP]

export function StylistPanel(props: { onApply(picks: Pick[]): void; onAdd(picks: Pick[]): void; onClose(): void }) {
  const [chip, setChip] = useState<string | null>(null)
  const [added, setAdded] = useState<string | null>(null)
  const bundles = chip === OFFER_CHIP ? OFFERS : LOOKS.filter((l) => l.title === chip)

  return (
    <Drawer label="A rule-based demo of the stylist" title="AI Room Stylist" onClose={props.onClose}>
      <p className="text-sm text-teak/85">How should the room feel?</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {CHIPS.map((c) => (
          <button key={c} type="button" aria-pressed={c === chip} onClick={() => { setChip(c); setAdded(null) }}
            className={`min-h-11 rounded-full border px-4 text-[13px] transition-colors ${FOCUS} ${c === chip ? 'border-teak bg-teak text-plaster' : 'border-teak/20 hover:bg-sand'}`}>{c}</button>
        ))}
      </div>
      <div aria-live="polite" className="divide-y divide-teak/10">
        {bundles.map((b) => {
          const picks = b.pieces.map((p) => ({ id: p.item.id, hex: p.swatch.hex }))
          return (
            <article key={b.title} className="py-5 last:pb-1">
              {chip === OFFER_CHIP && <p className={LABEL}>Bundle suggestion</p>}
              <h3 className="mt-1 font-serif text-xl font-medium leading-tight">{b.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-teak/85">{b.reason}</p>
              <ul className="my-3 space-y-2">
                {b.pieces.map((p) => (
                  <li key={p.item.id} className="flex items-center gap-2.5 text-[13px]">
                    <Dot hex={p.swatch.hex} size="size-5" />
                    <span>{p.item.name} <span className="text-teak/70">in {p.swatch.name}</span></span>
                  </li>
                ))}
              </ul>
              <div className="space-y-2">
                <button type="button" className={PRIMARY} onClick={() => props.onApply(picks)}>Apply this look</button>
                <button type="button" className={SECONDARY} onClick={() => { props.onAdd(picks); setAdded(b.title) }}>
                  {added === b.title ? 'Added. Add another set' : 'Add bundle to quote'}
                </button>
              </div>
            </article>
          )
        })}
      </div>
    </Drawer>
  )
}
