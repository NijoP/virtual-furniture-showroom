// Sample showroom catalogue for a concept demo. Names, sizes and prices are illustrative, not Red Cotton's real stock or price list.
export type ZoneId = 'living' | 'curtains' | 'dining' | 'bedroom' | 'rugs' | 'office'
export type ViewId = 'entrance' | ZoneId | 'overview'
export type Stock = 'In Stock' | 'Made to Order' | 'Slow-Moving Special Offer'
export type Kind =
  | 'sofa' | 'coffeeTable' | 'loungeChair' | 'arcLamp' | 'tvConsole'
  | 'sheer' | 'curtain' | 'blinds' | 'swatchStand'
  | 'diningTable' | 'sideboard' | 'pendants' | 'planters'
  | 'bed' | 'nightstand' | 'mirror'
  | 'juteRug' | 'woolRug' | 'rugRack' | 'cushions'
  | 'desk' | 'officeChair' | 'bookshelf' | 'fiddleLeaf'
export interface Swatch { name: string; hex: string }
export interface Item {
  id: string; kind: Kind; name: string; zone: ZoneId; category: string; description: string
  dimensions: string; materials: string; price: number; swatches: Swatch[]; pairingIds: string[]; stockStatus: Stock
}
export const SAMPLE_NOTE = 'Sample Showroom Catalog: illustrative items and prices for this concept demo.'
export const PRICE_TAG = 'Sample Showroom Price'
export const ZONES: { id: ZoneId; label: string; short: string }[] = [
  { id: 'living', label: 'Signature Living Gallery', short: 'Living' },
  { id: 'curtains', label: 'Curtains, Drapes & Blinds Wall', short: 'Curtains' },
  { id: 'dining', label: 'Dining & Entertaining Zone', short: 'Dining' },
  { id: 'bedroom', label: 'Bedroom Sanctuary', short: 'Bedroom' },
  { id: 'rugs', label: 'Rugs, Cushions & Soft Furnishings Studio', short: 'Rugs' },
  { id: 'office', label: 'Home Office & Lounge Corner', short: 'Office' },
]
export const VIEWS: { id: ViewId; label: string }[] = [
  { id: 'entrance', label: 'Entrance' }, { id: 'living', label: 'Living' }, { id: 'curtains', label: 'Curtains' }, { id: 'dining', label: 'Dining' },
  { id: 'bedroom', label: 'Bedroom' }, { id: 'rugs', label: 'Rugs' }, { id: 'office', label: 'Office' }, { id: 'overview', label: 'Overview' },
]
const W = { walnut: { name: 'Walnut', hex: '#5A3A26' }, oak: { name: 'Light oak', hex: '#C9A878' }, teak: { name: 'Teak', hex: '#8A5A34' }, ebony: { name: 'Ebony', hex: '#26211E' } }
const F = { oat: { name: 'Oat boucle', hex: '#DDD2BE' }, rust: { name: 'Terracotta', hex: '#9E3B2E' }, teal: { name: 'Teal velvet', hex: '#1F5F66' }, char: { name: 'Charcoal', hex: '#3A3835' }, olive: { name: 'Olive', hex: '#6B6B3A' }, blush: { name: 'Blush', hex: '#D7A9A0' }, ivory: { name: 'Ivory', hex: '#F2EBDD' }, sand: { name: 'Sand', hex: '#D8C7A8' } }
const mk = (id: string, kind: Kind, name: string, zone: ZoneId, category: string, description: string, dimensions: string, materials: string, price: number, stockStatus: Stock, pairingIds: string[], swatches: Swatch[]): Item =>
  ({ id, kind, name, zone, category, description, dimensions, materials, price, stockStatus, pairingIds, swatches })
export const CATALOG: Item[] = [
  mk('sofa', 'sofa', 'L-Shaped Modular Boucle Sofa', 'living', 'Sofas', 'A deep L-shaped sofa with loose back cushions, upholstered to order in the fabric you choose.', 'W 290 × D 170 × H 82 cm', 'Boucle upholstery, hardwood frame, oak legs', 84900, 'Made to Order', ['sheer', 'woolRug', 'cushions', 'coffeeTable'], [F.oat, F.rust, F.teal, F.char]),
  mk('coffeeTable', 'coffeeTable', 'Walnut Coffee Table Pair', 'living', 'Tables', 'Two rounded nesting tables with a soft bevelled edge.', 'Ø 90 and Ø 60 × H 40 cm', 'Walnut veneer, solid legs', 22900, 'In Stock', ['sofa', 'juteRug', 'planters'], [W.walnut, W.oak, W.ebony]),
  mk('loungeChair', 'loungeChair', 'Accent Lounge Chairs', 'living', 'Single Seaters', 'A pair of tub chairs with curved backs. A good place for a bolder fabric.', 'W 78 × D 80 × H 76 cm each', 'Velvet upholstery, turned timber legs', 24500, 'Slow-Moving Special Offer', ['cushions', 'arcLamp', 'curtain'], [{ name: 'Burnt orange', hex: '#C2571F' }, { name: 'Berry red', hex: '#8E2437' }, F.olive, F.oat]),
  mk('arcLamp', 'arcLamp', 'Arc Floor Lamp', 'living', 'Lighting', 'A brushed arc that reaches over the sofa, with a warm linen shade.', 'H 198 × reach 150 cm', 'Brushed metal, linen shade, stone base', 12800, 'In Stock', ['sofa', 'loungeChair'], [{ name: 'Brushed brass', hex: '#A98B5A' }, { name: 'Matte black', hex: '#1E1C1A' }, { name: 'Bronze', hex: '#6B4A2E' }]),
  mk('tvConsole', 'tvConsole', 'Slatted TV Console', 'living', 'Storage', 'A long, low media console with slatted sliding doors.', 'W 200 × D 42 × H 50 cm', 'Timber veneer, slatted doors', 36500, 'In Stock', ['sofa', 'planters', 'bookshelf'], [W.walnut, W.oak, W.ebony]),
  mk('sheer', 'sheer', 'Sheer Linen Drapes', 'curtains', 'Curtains', 'Full-height light-filtering sheers, stitched to your window width and drop.', 'Made to measure, per window', 'Linen-blend sheer, brass rod', 9800, 'Made to Order', ['sofa', 'curtain', 'woolRug'], [F.ivory, F.sand, { name: 'Mist grey', hex: '#C9CCC8' }]),
  mk('curtain', 'curtain', 'Blackout Terracotta Curtains', 'curtains', 'Curtains', 'Lined, pleated curtains that close a room for sleep or a film.', 'Made to measure, per window', 'Lined blackout weave, brass rod', 14500, 'Made to Order', ['sheer', 'bed', 'juteRug'], [F.rust, { name: 'Indigo', hex: '#2B3A5C' }, { name: 'Forest', hex: '#2F4A3C' }, { name: 'Mustard', hex: '#C29A2E' }]),
  mk('blinds', 'blinds', 'Timber Venetian Blinds', 'curtains', 'Blinds', 'Slatted timber blinds made to the opening, for study and balcony windows.', 'Made to measure, per window', 'Timber slats, corded lift', 11200, 'In Stock', ['desk', 'sideboard'], [W.teak, W.oak, { name: 'White', hex: '#EFECE6' }]),
  mk('swatchStand', 'swatchStand', 'Fabric Swatch Stand', 'curtains', 'Fabrics', 'Hanging fabric lengths to compare by daylight before you choose.', 'W 120 × H 170 cm', 'Curtain and upholstery fabrics, brass frame', 1450, 'In Stock', ['sheer', 'curtain', 'cushions'], [F.rust, F.teal, { name: 'Mustard', hex: '#C29A2E' }, F.sand]),
  mk('diningTable', 'diningTable', 'Teak 6-Seater Dining Table', 'dining', 'Dining', 'A solid-top table with six upholstered chairs; seat fabric chosen to match your curtains.', 'W 190 × D 95 × H 76 cm', 'Solid teak, upholstered seats', 78000, 'Made to Order', ['sideboard', 'pendants', 'planters'], [W.teak, W.walnut, W.oak]),
  mk('sideboard', 'sideboard', 'Sculpted Sideboard', 'dining', 'Storage', 'A long, low sideboard on slim legs with fluted push doors.', 'W 180 × D 45 × H 75 cm', 'Timber veneer, fluted fronts', 32500, 'In Stock', ['diningTable', 'planters'], [W.oak, W.walnut, { name: 'Sage lacquer', hex: '#8E9A84' }]),
  mk('pendants', 'pendants', 'Brass Pendant Cluster', 'dining', 'Lighting', 'Three dome pendants hung at staggered heights over the table.', 'Ø 32 cm each, adjustable drop', 'Spun metal domes, fabric cord', 16800, 'In Stock', ['diningTable', 'arcLamp'], [{ name: 'Brushed brass', hex: '#A98B5A' }, { name: 'Matte black', hex: '#1E1C1A' }, { name: 'Terracotta', hex: '#B5533C' }]),
  mk('planters', 'planters', 'Ceramic Planters & Vases', 'dining', 'Home Decor', 'A set of three glazed planters in graded heights.', 'H 28 / 40 / 55 cm', 'Glazed ceramic', 4200, 'Slow-Moving Special Offer', ['sideboard', 'coffeeTable'], [{ name: 'Glazed teal', hex: '#2F7C84' }, { name: 'Chalk white', hex: '#EDE8DE' }, { name: 'Terracotta', hex: '#B5533C' }]),
  mk('bed', 'bed', 'Upholstered King Platform Bed', 'bedroom', 'Beds', 'A low platform bed with a padded headboard, dressed in layered linen and a throw.', 'W 195 × L 215 × H 110 cm', 'Upholstered headboard, timber platform', 92000, 'Made to Order', ['nightstand', 'curtain', 'woolRug', 'cushions'], [F.oat, F.blush, F.olive, F.char]),
  mk('nightstand', 'nightstand', 'Nightstands with Bedside Lamps', 'bedroom', 'Bedroom', 'A pair of single-drawer nightstands, each with a warm ceramic lamp.', 'W 50 × D 40 × H 55 cm each', 'Timber veneer, ceramic lamp, linen shade', 18400, 'In Stock', ['bed', 'mirror'], [W.oak, W.walnut, W.ebony]),
  mk('mirror', 'mirror', 'Arched Dressing Mirror', 'bedroom', 'Bedroom', 'A full-length arched mirror that leans or fixes to the wall.', 'W 80 × H 190 cm', 'Mirror glass, slim metal frame', 14900, 'Slow-Moving Special Offer', ['bed', 'nightstand'], [{ name: 'Brushed brass', hex: '#A98B5A' }, { name: 'Matte black', hex: '#1E1C1A' }, W.oak]),
  mk('juteRug', 'juteRug', 'Handwoven Jute Rug', 'rugs', 'Rugs', 'A round, hand-braided jute rug with a natural, slightly uneven weave.', 'Ø 220 cm', 'Braided jute', 8900, 'In Stock', ['coffeeTable', 'cushions', 'curtain'], [{ name: 'Natural', hex: '#C4A574' }, { name: 'Bleached', hex: '#E3D6BC' }, { name: 'Tobacco', hex: '#8B6A3E' }]),
  mk('woolRug', 'woolRug', 'Geometric Wool Rug', 'rugs', 'Rugs', 'A flat-woven wool rug with a quiet geometric border.', '200 × 300 cm', 'Flat-woven wool', 21500, 'Slow-Moving Special Offer', ['sofa', 'sheer', 'bed'], [{ name: 'Ivory & rust', hex: '#E7DCC8' }, { name: 'Slate', hex: '#6F7A80' }, { name: 'Sage', hex: '#9AA68A' }]),
  mk('rugRack', 'rugRack', 'Tiered Carpet Display', 'rugs', 'Rugs', 'Hanging runners and carpets on a tiered rack, to flip through like pages.', 'Runners from 80 × 240 cm', 'Wool and cotton weaves', 12400, 'In Stock', ['woolRug', 'juteRug'], [F.rust, { name: 'Indigo', hex: '#2B3A5C' }, F.sand]),
  mk('cushions', 'cushions', 'Cushion Wall', 'rugs', 'Cushions', 'Cushions in coordinated prints, stitched in the workshop. Shown as a wall to choose from.', '45 × 45 cm, sold in sets of three', 'Printed cotton and linen covers', 3600, 'In Stock', ['sofa', 'loungeChair', 'bed'], [{ name: 'Marigold', hex: '#D9A036' }, { name: 'Terracotta', hex: '#B5533C' }, { name: 'Teal', hex: '#2E6F73' }, F.blush]),
  mk('desk', 'desk', 'Oak Executive Desk', 'office', 'Home Office', 'A clean-lined desk with a drawer pedestal and a cable channel.', 'W 160 × D 75 × H 75 cm', 'Oak veneer, solid legs', 41500, 'Made to Order', ['officeChair', 'bookshelf', 'blinds'], [W.oak, W.walnut, W.ebony]),
  mk('officeChair', 'officeChair', 'Ergonomic Desk Chair', 'office', 'Home Office', 'A supportive swivel chair upholstered to sit comfortably in a living space.', 'W 66 × D 66 × H 95–105 cm', 'Fabric upholstery, five-star base', 19800, 'In Stock', ['desk'], [F.char, F.teal, F.rust, F.oat]),
  mk('bookshelf', 'bookshelf', 'Open Oak Bookshelf', 'office', 'Storage', 'An open shelf wall for books, baskets and objects.', 'W 120 × D 34 × H 200 cm', 'Oak veneer', 27500, 'In Stock', ['desk', 'tvConsole', 'planters'], [W.oak, W.walnut, { name: 'Sage lacquer', hex: '#8E9A84' }]),
  mk('fiddleLeaf', 'fiddleLeaf', 'Fiddle-Leaf Fig in Architectural Planter', 'office', 'Home Decor', 'A tall indoor plant in a ribbed floor planter.', 'H 170 cm with planter', 'Fibrestone planter', 6900, 'In Stock', ['desk', 'planters'], [{ name: 'Chalk white', hex: '#EDE8DE' }, { name: 'Terracotta', hex: '#B5533C' }, { name: 'Graphite', hex: '#3A3835' }]),
]
export const byId = (id: string) => CATALOG.find((i) => i.id === id)
export const inr = (n: number) => '₹' + n.toLocaleString('en-IN')
// Demo WhatsApp line: the concept's author (Tusk Innovations), not the showroom.
export const WHATSAPP = '918590592971'
