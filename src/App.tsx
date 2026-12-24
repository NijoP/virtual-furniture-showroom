import { useCallback, useEffect, useRef, useState } from 'react'
import { Showroom, type Mode } from './scene/Showroom'
import { Hud } from './components/Hud'
import type { ViewId } from './data/catalog'

export default function App() {
  const host = useRef<HTMLDivElement>(null)
  const room = useRef<Showroom | null>(null)
  const [entered, setEntered] = useState(false)
  const [view, setView] = useState<ViewId>('entrance')
  const [mode, setMode] = useState<Mode>('orbit')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [swatches, setSwatches] = useState<Record<string, string>>({})
  const [hover, setHover] = useState<{ id: string; x: number; y: number } | null>(null)

  useEffect(() => {
    if (!host.current) return
    const s = new Showroom(host.current, { onSelect: (id) => setSelectedId(id), onHover: (id, x, y) => setHover(id ? { id, x, y } : null) })
    room.current = s
    return () => { s.dispose(); room.current = null }
  }, [])

  const onView = useCallback((v: ViewId) => { setView(v); setSelectedId(null); room.current?.goTo(v) }, [])
  const onSelect = useCallback((id: string | null) => { setSelectedId(id); if (id) room.current?.focusItem(id) }, [])
  const onSwatch = useCallback((id: string, hex: string) => { setSwatches((s) => ({ ...s, [id]: hex })); room.current?.setSwatch(id, hex) }, [])
  const onMode = useCallback((m: Mode) => { setMode(m); room.current?.setMode(m) }, [])
  const onEnter = useCallback(() => { setEntered(true); room.current?.goTo('entrance') }, [])

  return (
    <div className="fixed inset-0">
      <div ref={host} className="absolute inset-0" />
      <Hud entered={entered} onEnter={onEnter} view={view} onView={onView} mode={mode} onMode={onMode}
        hover={hover} selectedId={selectedId} onSelect={onSelect} swatches={swatches} onSwatch={onSwatch} />
    </div>
  )
}
