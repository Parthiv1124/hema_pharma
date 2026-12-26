'use client'

import { useState } from 'react'
import Image from 'next/image'
import { motion, AnimatePresence } from 'framer-motion'
import { cn } from '@/lib/utils'
import { markets, regions, type Market, type Region } from './marketsData'

/* ─── Placing a country on the map picture ───
   Turns longitude and latitude into a position on public/images/world-map.png (1050 × 600),
   in percent, so markers stay on their country at every screen size. The numbers come from
   matching 25 coastline points (Cape Horn, southern India, Florida, …) to the picture;
   they land within about 2 px on average. If the picture changes, they must be redone. */
function placeOnMap([longitude, latitude]: [number, number]) {
  const lon = longitude / 180
  const lat = latitude / 90
  const x = 490.171 + lon * (432.488 + 7.798 * lat ** 2 - 23.218 * lat ** 4)
  const y = 340.44 - 256.941 * lat - 29.469 * lat ** 3 - 68.636 * lat ** 5
  return { x: (x / 1050) * 100, y: (y / 600) * 100 }
}

/* The picture has wide empty margins; this is the part that is shown, in its own pixels */
const VIEW = { left: 66, top: 36, width: 900, height: 490 }
const pictureStyle = {
  width: `${(1050 / VIEW.width) * 100}%`,
  left: `${(-VIEW.left / VIEW.width) * 100}%`,
  top: `${(-VIEW.top / VIEW.height) * 100}%`,
}

/** The same position, in percent of the visible part */
function placeInView(coordinates: [number, number]) {
  const { x, y } = placeOnMap(coordinates)
  return {
    x: ((x * 10.5 - VIEW.left) / VIEW.width) * 100,
    y: ((y * 6 - VIEW.top) / VIEW.height) * 100,
  }
}

function GoldPin({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 34" fill="none" className={className} aria-hidden="true">
      <path
        d="M12 0C5.373 0 0 5.373 0 12c0 9 12 22 12 22s12-13 12-22c0-6.627-5.373-12-12-12z"
        fill="#F5A623"
      />
      <circle cx="12" cy="11" r="4.5" fill="white" />
    </svg>
  )
}

function Tooltip({ market }: { market: Market }) {
  const { x, y } = placeInView(market.coordinates)
  const below = y < 45
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.15 }}
      className={cn(
        'pointer-events-none absolute z-20 w-56 -translate-x-1/2 rounded-xl border border-white/10 bg-slate-900/95 px-4 py-3 shadow-2xl',
        below ? 'mt-2' : '-mt-9 -translate-y-full'
      )}
      // Kept inside the map's edges on narrow screens
      style={{ left: `clamp(7rem, ${x}%, calc(100% - 7rem))`, top: `${y}%` }}
    >
      <p className="text-sm font-semibold text-sky-400">{market.country}</p>
      <p className="mt-0.5 text-[10px] font-medium uppercase tracking-widest text-slate-400">
        {market.region}
      </p>
      <p className="mt-2 text-xs leading-snug text-slate-300">{market.description}</p>
    </motion.div>
  )
}

export default function MarketsMap() {
  const [activeRegion, setActiveRegion] = useState<Region>('All')
  const [selected, setSelected] = useState<Market | null>(null)

  const visibleMarkets = (
    activeRegion === 'All' ? [...markets] : markets.filter((m) => m.region === activeRegion)
  ).sort((a, b) => b.coordinates[1] - a.coordinates[1]) // southern pins overlap northern ones

  return (
    <div className="relative w-full select-none">
      <div className="flex flex-wrap justify-center gap-2">
        {regions.map((r) => (
          <button
            key={r}
            onClick={() => {
              setSelected(null)
              setActiveRegion(r)
            }}
            aria-pressed={activeRegion === r}
            className={cn(
              'relative cursor-pointer rounded-full px-4 py-1.5 text-xs font-semibold tracking-wide transition-colors duration-200',
              activeRegion === r
                ? 'text-white'
                : 'border border-white/40 text-white/90 hover:border-white hover:text-white'
            )}
          >
            {activeRegion === r && (
              <motion.span
                layoutId="pill"
                className="absolute inset-0 rounded-full bg-[#0c2d6b]"
                transition={{ type: 'spring', stiffness: 380, damping: 30 }}
              />
            )}
            <span className="relative">{r}</span>
          </button>
        ))}
      </div>

      <div className="relative mt-8">
        <div
          className="relative overflow-hidden rounded-2xl bg-white"
          style={{ aspectRatio: `${VIEW.width} / ${VIEW.height}` }}
        >
          <Image
            src="/images/world-map.png"
            alt="World map with a marker on each country we deliver to"
            width={1050}
            height={600}
            className="absolute h-auto max-w-none"
            style={pictureStyle}
            priority
          />
          <AnimatePresence>
            {visibleMarkets.map((market) => {
              const { x, y } = placeInView(market.coordinates)
              return (
                /* The outer box holds the tip of the pin on the country. The animation runs on the
                   inner button, because it replaces any transform on the element it animates. */
                <div
                  key={market.country}
                  className="absolute w-[clamp(9px,2%,24px)] -translate-x-1/2 -translate-y-full"
                  style={{ left: `${x}%`, top: `${y}%` }}
                >
                  <motion.button
                    type="button"
                    aria-label={market.country}
                    className="relative block w-full origin-bottom cursor-pointer before:absolute before:-inset-1"
                    initial={{ opacity: 0, scale: 0 }}
                    animate={{ opacity: 1, scale: 1 }}
                    whileHover={{ scale: 1.25 }}
                    transition={{ duration: 0.3 }}
                    onMouseEnter={() => setSelected(market)}
                    onMouseLeave={() => setSelected(null)}
                    onFocus={() => setSelected(market)}
                    onBlur={() => setSelected(null)}
                    onClick={() => setSelected(market)}
                  >
                    <GoldPin className="block h-auto w-full" />
                  </motion.button>
                </div>
              )
            })}
          </AnimatePresence>
        </div>
        <AnimatePresence>
          {selected && <Tooltip key={selected.country} market={selected} />}
        </AnimatePresence>
      </div>

      <div className="mt-6 flex items-center justify-center gap-2">
        <GoldPin className="h-5 w-3.5" />
        <span className="text-xs text-white/90">API delivery markets</span>
      </div>
    </div>
  )
}
