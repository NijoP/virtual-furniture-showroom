import { ChevronRight } from 'lucide-react'
import { byId, inr, PRICE_TAG } from '../data/catalog'
import type { Item, Kind, Stock } from '../data/catalog'
import { Dot, Drawer, FOCUS, LABEL, PRIMARY, SECONDARY, waLink } from './Drawer'

const CHIP: Record<Stock, string> = {
  'Slow-Moving Special Offer': 'bg-rust text-plaster',
  'Made to Order': 'bg-brass text-teak',
  'In Stock': 'bg-teak text-plaster',
}

const FABRIC: Kind[] = ['sofa', 'loungeChair', 'sheer', 'curtain', 'swatchStand', 'bed', 'cushions', 'officeChair']
const WOOD: Kind[] = ['coffeeTable', 'tvConsole', 'diningTable', 'nightstand', 'desk']
const COLOUR: Kind[] = ['planters', 'juteRug', 'woolRug', 'rugRack', 'fiddleLeaf']
const swatchTitle = (k: Kind) => FABRIC.includes(k) ? 'Fabric' : WOOD.includes(k) ? 'Wood finish' : COLOUR.includes(k) ? 'Colour' : 'Finish'

export function Inspector(props: {
  item: Item; hex: string; inQuote: number
  onClose(): void; onSelect(id: string): void; onSwatch(id: string, hex: string): void; onAdd(): void
}) {
  const { item, hex } = props
  const pairs = item.pairingIds.map(byId).filter((i) => i !== undefined)
  const swatch = item.swatches.find((s) => s.hex === hex)?.name ?? item.swatches[0].name
  return (
    <Drawer key={item.id} label={item.category} title={item.name} onClose={props.onClose}
      footer={
        <>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={props.onAdd} className={`${PRIMARY} px-2! text-[13px]!`}>Add to Room Quote</button>
            <a href={waLink(`Hi, I would like to know more about: ${item.name} (${swatch})`)} target="_blank" rel="noopener noreferrer"
              className={`${SECONDARY} px-2! text-[13px]!`}>WhatsApp enquiry</a>
          </div>
          <p aria-live="polite" className="mt-1.5 text-center text-xs text-teak/75">
            {props.inQuote > 0 && `${props.inQuote} in your quote · `}Demo line: goes to Tusk Innovations
          </p>
        </>
      }>
      <p className="mb-3 flex flex-wrap items-baseline gap-x-3">
        <span className="font-serif text-4xl font-medium leading-none lining-nums">{inr(item.price)}</span>
        <span className="text-xs text-teak/75">{PRICE_TAG}</span>
      </p>
      <span className={`inline-block rounded-full px-3 py-1 text-xs font-medium ${CHIP[item.stockStatus]}`}>{item.stockStatus}</span>
      <p className="mt-3 text-sm leading-relaxed text-teak/85">{item.description}</p>
      <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-[13px]">
        <dt className="text-teak/70">Dimensions</dt><dd>{item.dimensions}</dd>
        <dt className="text-teak/70">Materials</dt><dd>{item.materials}</dd>
      </dl>

      <h3 className={`${LABEL} mt-5`}>{swatchTitle(item.kind)}</h3>
      <div className="mt-2 grid grid-cols-2 gap-2">
        {item.swatches.map((s) => (
          <button key={s.hex} type="button" aria-pressed={s.hex === hex} onClick={() => props.onSwatch(item.id, s.hex)}
            className={`flex min-h-11 items-center gap-2.5 rounded-full border py-1.5 pl-2 pr-3 text-left text-[13px] leading-tight transition-colors ${FOCUS} ${s.hex === hex ? 'border-teak bg-sand' : 'border-teak/15 hover:border-teak/40'}`}>
            <Dot hex={s.hex} size="size-7" />{s.name}
          </button>
        ))}
      </div>

      <h3 className={`${LABEL} mt-5`}>Complete the room</h3>
      <ul className="mt-1 divide-y divide-teak/10">
        {pairs.map((p) => (
          <li key={p.id}>
            <button type="button" onClick={() => props.onSelect(p.id)}
              className={`flex min-h-11 w-full items-center justify-between gap-3 text-left text-sm hover:text-rust ${FOCUS}`}>
              {p.name}<ChevronRight size={16} strokeWidth={1.5} aria-hidden />
            </button>
          </li>
        ))}
      </ul>
    </Drawer>
  )
}
