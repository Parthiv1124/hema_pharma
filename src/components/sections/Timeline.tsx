'use client'

import { useRef, useState, type CSSProperties } from 'react'
import {
  AnimatePresence,
  motion,
  useAnimationFrame,
  useInView,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from 'framer-motion'
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react'
import { Container } from '@/components/ui/Container'
import { cn } from '@/lib/utils'
import { TimelineArt } from './TimelineArt'

// Wording follows the "Our Journey" page of the company brochure
const milestones: { year: number; title: string; lines: string[] }[] = [
  { year: 2012, title: 'API INTERMEDIATES', lines: ['We embark on the production of API intermediates.'] },
  { year: 2015, title: 'PRODUCTION OF APIs', lines: ['With unwavering commitment and expertise, we proudly embark on the production of APIs'] },
  { year: 2017, title: 'GMP CERTIFICATION', lines: ['Our relentless pursuit of quality and compliance has been rewarded as we proudly receive GMP Certification'] },
  { year: 2020, title: 'WHO-GMP STANDARD', lines: ["We're thrilled to announce that our manufacturing standards have been recognized with the WHO-GMP Standard."] },
  { year: 2021, title: 'NEW GMP BLOCK', lines: ['Constructed a new GMP Manufacturing block'] },
  { year: 2022, title: '257 METRIC TONNES', lines: ['Production capacity increased to 257 Metric Tonnes'] },
  { year: 2023, title: 'R&D AND QA', lines: ['Strengthened R&D and QA capacities for developing and filing DMF (WHO-GMP Renewal)'] },
  { year: 2024, title: 'CLOSE PART OF DMF', lines: ['Close Part of DMF (20 APIs)', 'Regulatory Support'] },
  { year: 2026, title: 'WRITTEN CONFIRMATION', lines: ['Written Confirmation (20 APIs)', 'Expansion of Facility (New GMP Area)', 'CEP & EU-GMP (Under Process)'] },
]

const COUNT = milestones.length
/** How long each milestone stays in front */
const SECONDS_PER_STEP = 6

/* Places around the ring for the eight years that are not in front, clockwise from the
   left. Angles are measured from the back of the ring; the ring is wide on large screens
   (the milestone card sits inside it) and an arch above the card on small ones. */
const WIDE_ANGLES = [-100, -64, -38, -13, 13, 38, 64, 100]
const SMALL_ANGLES = [-105, -72, -43, -14, 14, 43, 72, 105]
const TILTS = [-34, -26, -13, -4, 4, 13, 26, 34]

function onRing(angle: number, ring: { cy: number; rx: number; ry: number }) {
  const a = (angle * Math.PI) / 180
  // Rounded so the server and the browser print exactly the same numbers
  return {
    x: `${(50 + ring.rx * Math.sin(a)).toFixed(2)}%`,
    y: `${(ring.cy - ring.ry * Math.cos(a)).toFixed(2)}%`,
  }
}

const slots = WIDE_ANGLES.map((angle, i) => {
  const wide = onRing(angle, { cy: 54, rx: 43.4, ry: 43.5 })
  const small = onRing(SMALL_ANGLES[i], { cy: 64, rx: 41, ry: 51 })
  return { '--x': small.x, '--y': small.y, '--wx': wide.x, '--wy': wide.y, '--tilt': `${TILTS[i]}deg` }
})
/** Where a year rests while its milestone is in front */
const frontSlot = { '--x': '50%', '--y': '64%', '--wx': '50%', '--wy': '52%', '--tilt': '0deg' }

const yearGradient = 'bg-gradient-to-r from-[#0c2d6b] via-[#15508a] to-[#23b3ab] bg-clip-text text-transparent'

/* ─── The ring itself ─── */
function Ring() {
  return (
    <>
      <svg viewBox="0 0 1280 480" className="absolute inset-0 hidden h-full w-full lg:block" aria-hidden="true">
        <ellipse cx="640" cy="259" rx="556" ry="208" fill="none" stroke="#c3d3e5" strokeWidth="2.5" />
        <path d="M84 259a556 208 0 0 1 1112 0" fill="none" stroke="#c3d3e5" strokeWidth="9" />
      </svg>
      <svg viewBox="0 0 180 100" className="absolute inset-0 h-full w-full overflow-visible lg:hidden" aria-hidden="true">
        <ellipse cx="90" cy="64" rx="73.8" ry="51" fill="none" stroke="#c3d3e5" strokeWidth="2" />
      </svg>
    </>
  )
}

/* ─── Curved frame of the milestone card (large screens) ─── */
function CurvedFrame() {
  return (
    <svg viewBox="0 0 780 270" className="absolute inset-0 hidden h-full w-full overflow-visible drop-shadow-[0_10px_26px_rgba(35,140,190,0.28)] lg:block" aria-hidden="true">
      <defs>
        <linearGradient id="timeline-frame" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#2f6fb3" />
          <stop offset="0.5" stopColor="#5cc9e6" />
          <stop offset="1" stopColor="#3fcfb8" />
        </linearGradient>
      </defs>
      <path
        d="M20 2Q390 52 760 2q18-2 18 16V216q0 18-18 20Q390 300 20 236 2 234 2 216V18Q2 0 20 2Z"
        fill="#fbfdff"
        stroke="url(#timeline-frame)"
        strokeWidth="3.5"
      />
    </svg>
  )
}

/* ─── Background drawing ─── */
function Backdrop() {
  return (
    <svg
      viewBox="0 0 420 260"
      className="pointer-events-none absolute right-0 top-0 h-40 w-auto opacity-50 md:h-64 md:opacity-80"
      aria-hidden="true"
    >
      <g stroke="#c5d5e6" strokeWidth="1.5" fill="none">
        <path d="M20 66 118 106 256 104 330 178 408 212M256 104 238 48 180 0M256 104 212 134 226 172M330 178 344 94 420 66M344 94 300 0M330 178 308 218M212 134 180 128" />
      </g>
      <g fill="#c9dcec">
        <circle cx="256" cy="104" r="13" />
        <circle cx="330" cy="178" r="15" />
        <circle cx="344" cy="94" r="11" />
        <circle cx="238" cy="48" r="8" />
        <circle cx="212" cy="134" r="8" />
        <circle cx="226" cy="172" r="7" />
        <circle cx="118" cy="106" r="6" />
        <circle cx="20" cy="66" r="5" />
        <circle cx="308" cy="218" r="7" />
        <circle cx="180" cy="128" r="5" />
        <circle cx="408" cy="212" r="5" />
      </g>
    </svg>
  )
}

const controlBox =
  'flex items-center rounded-xl border border-[#cfdcea] bg-white text-[#0c2d6b] shadow-[0_4px_14px_rgba(20,60,110,0.12)]'

function RingTimeline() {
  const ref = useRef<HTMLDivElement>(null)
  const inView = useInView(ref, { margin: '-15%' })
  const reduceMotion = useReducedMotion()
  // null until the visitor uses the button; reduced-motion visitors start paused
  const [playChoice, setPlayChoice] = useState<boolean | null>(null)
  const playing = playChoice ?? !reduceMotion

  // 0 at the first milestone, 1 at the second and so on, with the fraction as time passes
  const position = useMotionValue(0)
  const marker = useTransform(position, (p) => `${(p / COUNT) * 100}%`)
  const lastTime = useRef<number | null>(null)
  const [active, setActive] = useState(0)

  useAnimationFrame((time) => {
    // Cap the gap so nothing is skipped after the tab was in the background
    const elapsed = Math.min(time - (lastTime.current ?? time), 1000)
    lastTime.current = time
    if (!playing || !inView) return
    position.set((position.get() + elapsed / 1000 / SECONDS_PER_STEP) % COUNT)
    const next = Math.floor(position.get())
    if (next !== active) setActive(next)
  })

  const goTo = (index: number) => {
    const target = (index + COUNT) % COUNT
    position.set(target)
    setActive(target)
  }

  const { year, title, lines } = milestones[active]

  return (
    <div ref={ref} className="relative mx-auto max-w-xl lg:aspect-[1280/480] lg:max-w-none">
      {/* Ring with the years. The other years always stay in order, clockwise. */}
      <div className="relative aspect-[9/5] lg:absolute lg:inset-0 lg:aspect-auto">
        <Ring />
        {milestones.map((m, i) => {
          const inFront = i === active
          const slot = inFront ? frontSlot : slots[i < active ? i : i - 1]
          return (
            <button
              key={m.year}
              type="button"
              onClick={() => goTo(i)}
              aria-label={`Show ${m.year}`}
              tabIndex={inFront ? -1 : 0}
              style={slot as CSSProperties}
              className={cn(
                'absolute left-[var(--x)] top-[var(--y)] flex h-11 w-[3.25rem] -translate-x-1/2 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg border border-[#b7c9de] bg-white/90 text-sm font-bold text-[#0c2d6b] shadow-[2px_2px_0_#c9d7e6]',
                'transition-all duration-700 ease-out hover:border-brand-500 hover:text-brand-600 motion-reduce:transition-none',
                'sm:h-14 sm:w-[4.5rem] sm:text-lg',
                'lg:left-[var(--wx)] lg:top-[var(--wy)] lg:h-[20.5%] lg:w-[8.6%] lg:rounded-xl lg:text-xl lg:shadow-[3px_3px_0_#c9d7e6] lg:[transform:perspective(600px)_rotateY(var(--tilt))] xl:text-2xl',
                inFront && 'pointer-events-none scale-150 opacity-0'
              )}
            >
              {m.year}
            </button>
          )
        })}
        <p
          className={cn('absolute left-1/2 top-[66%] -translate-x-1/2 -translate-y-1/2 text-5xl font-extrabold sm:text-7xl lg:hidden', yearGradient)}
          aria-hidden="true"
        >
          {year}
        </p>
      </div>

      {/* The milestone in front */}
      <div
        className="relative z-10 rounded-2xl border-2 border-[#5cc9e6] bg-[#fbfdff] p-3 shadow-[0_10px_26px_rgba(35,140,190,0.22)] lg:absolute lg:left-[19.5%] lg:top-[25.5%] lg:h-[56.25%] lg:w-[61%] lg:border-0 lg:bg-transparent lg:p-0 lg:shadow-none"
        aria-hidden="true"
      >
        <CurvedFrame />
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={year}
            className="relative h-[23.5rem] sm:h-[33rem] lg:flex lg:h-full lg:items-center lg:gap-[4%] lg:pl-[3%] lg:pr-[6%]"
            initial={{ opacity: 0, scale: reduceMotion ? 1 : 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: reduceMotion ? 1 : 0.96 }}
            transition={{ duration: 0.3 }}
          >
            <div className="h-48 overflow-hidden rounded-xl sm:h-[22.5rem] lg:h-[72%] lg:w-[42%] lg:shrink-0 lg:translate-y-[2%] lg:skew-y-[3deg] lg:shadow-[0_6px_16px_rgba(20,60,110,0.18)]">
              <TimelineArt year={year} />
            </div>
            <div className="px-2 pt-4 lg:min-w-0 lg:flex-1 lg:px-0 lg:pt-3">
              <p className={cn('hidden w-fit text-5xl font-extrabold leading-none lg:block xl:text-6xl', yearGradient)}>{year}</p>
              <p className="w-fit rounded-md bg-[#dfe8f2] px-2.5 py-1 text-xs font-bold text-[#12386f] sm:text-sm lg:mt-2.5 lg:text-xs xl:text-sm">
                MILESTONE <span className="px-0.5 text-[0.7em]">■</span> {title}
              </p>
              <div className="mt-3 space-y-1 text-base leading-relaxed text-gray-800 sm:text-lg lg:mt-2 lg:text-sm lg:leading-snug xl:text-[1.05rem]">
                {lines.map((line) => (
                  <p key={line}>{line}</p>
                ))}
              </div>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Controls */}
      <div className="relative z-20 mt-4 flex items-center justify-between lg:absolute lg:inset-x-[21%] lg:bottom-[1%] lg:mt-0">
        <button
          type="button"
          onClick={() => setPlayChoice(!playing)}
          className={cn(controlBox, 'h-11 cursor-pointer gap-2 px-4 text-base font-semibold transition-colors hover:text-brand-600')}
        >
          {playing ? <Pause className="h-4 w-4" aria-hidden="true" /> : <Play className="h-4 w-4" aria-hidden="true" />}
          {playing ? 'Pause' : 'Play'}
        </button>
        <div className={cn(controlBox, 'h-11')}>
          <button
            type="button"
            onClick={() => goTo(active - 1)}
            aria-label="Previous milestone"
            className="flex h-11 w-11 cursor-pointer items-center justify-center transition-colors hover:text-brand-600"
          >
            <ChevronLeft className="h-5 w-5" aria-hidden="true" />
          </button>
          <div className="relative h-0.5 w-16 rounded-full bg-[#cfdcea]" aria-hidden="true">
            <motion.div className="absolute inset-y-0 left-0 rounded-full bg-brand-600" style={{ width: marker }} />
            <motion.div className="absolute top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-brand-600" style={{ left: marker }} />
          </div>
          <button
            type="button"
            onClick={() => goTo(active + 1)}
            aria-label="Next milestone"
            className="flex h-11 w-11 cursor-pointer items-center justify-center transition-colors hover:text-brand-600"
          >
            <ChevronRight className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* The full journey as plain text for screen readers and search engines */}
      <ol className="sr-only">
        {milestones.map((m) => (
          <li key={m.year}>
            {m.year}: {m.lines.join('. ')}
          </li>
        ))}
      </ol>
    </div>
  )
}

export function Timeline() {
  return (
    <section className="relative overflow-hidden bg-gradient-to-b from-white via-[#f7faff] to-[#eaf1f9] py-16 md:py-24">
      <Backdrop />
      <Container className="relative">
        <div className="mb-8 lg:mb-10">
          <span className="text-sm font-semibold tracking-widest text-brand-500 uppercase">
            Our Journey
          </span>
          <h2 className="mt-3 text-3xl font-bold tracking-tight text-[#0c2d6b] md:text-4xl">
            A Decade of Growth
          </h2>
          <div className="mt-4 h-0.5 w-20 bg-[#c3d3e5]" aria-hidden="true" />
        </div>
        <RingTimeline />
      </Container>
    </section>
  )
}
