'use client'

import { useRef, useState } from 'react'
import {
  AnimatePresence,
  animate,
  motion,
  useAnimationFrame,
  useInView,
  useMotionValue,
  useReducedMotion,
} from 'framer-motion'
import { Pause, Play } from 'lucide-react'
import { Container } from '@/components/ui/Container'
import { cn } from '@/lib/utils'

// Wording follows the "Our Journey" page of the company brochure
const milestones: { year: number; lines: string[] }[] = [
  { year: 2012, lines: ['We embark on the production of API intermediates.'] },
  { year: 2015, lines: ['With unwavering commitment and expertise, we proudly embark on the production of APIs'] },
  { year: 2017, lines: ['Our relentless pursuit of quality and compliance has been rewarded as we proudly receive GMP Certification'] },
  { year: 2020, lines: ["We're thrilled to announce that our manufacturing standards have been recognized with the WHO-GMP Standard."] },
  { year: 2021, lines: ['Constructed a new GMP Manufacturing block'] },
  { year: 2022, lines: ['Production capacity increased to 257 Metric Tonnes'] },
  { year: 2023, lines: ['Strengthened R&D and QA capacities for developing and filing DMF (WHO-GMP Renewal)'] },
  { year: 2024, lines: ['Close Part of DMF (20 APIs)', 'Regulatory Support'] },
  { year: 2026, lines: ['Written Confirmation (20 APIs)', 'Expansion of Facility (New GMP Area)', 'CEP & EU-GMP (Under Process)'] },
]

const STEP = 360 / milestones.length
/** Time the hand takes from one milestone to the next */
const SECONDS_PER_STEP = 6

/** Where a year sits on the clock face, in percent of its width */
function yearPosition(index: number) {
  const a = (index * STEP * Math.PI) / 180
  const radius = 38
  // Rounded so the server and the browser print exactly the same numbers
  return {
    left: `${(50 + radius * Math.sin(a)).toFixed(3)}%`,
    top: `${(50 - radius * Math.cos(a)).toFixed(3)}%`,
  }
}

function ClockTimeline() {
  const ref = useRef<HTMLDivElement>(null)
  const inView = useInView(ref, { margin: '-15%' })
  const reduceMotion = useReducedMotion()
  // null until the visitor uses the button; reduced-motion visitors start paused
  const [playChoice, setPlayChoice] = useState<boolean | null>(null)
  const playing = playChoice ?? !reduceMotion

  // Degrees clockwise from 12 o'clock. Keeps growing, so nothing jumps after a full turn.
  const angle = useMotionValue(0)
  const jumping = useRef(false)
  const lastTime = useRef<number | null>(null)
  const [active, setActive] = useState(0)

  useAnimationFrame((time) => {
    // Cap the gap so the hand doesn't leap after the tab was in the background
    const elapsed = Math.min(time - (lastTime.current ?? time), 1000)
    lastTime.current = time
    if (jumping.current) return
    if (playing && inView) {
      angle.set(angle.get() + (elapsed / 1000) * (STEP / SECONDS_PER_STEP))
    }
    // The small offset absorbs rounding when the hand rests exactly on a year
    const next = Math.floor((angle.get() + 0.01) / STEP) % milestones.length
    if (next !== active) setActive(next)
  })

  const goTo = (index: number) => {
    const forward = (((index * STEP - angle.get()) % 360) + 360) % 360
    jumping.current = true
    setActive(index)
    animate(angle, angle.get() + forward, {
      duration: reduceMotion ? 0 : 0.9,
      ease: [0.16, 1, 0.3, 1],
      onComplete: () => {
        jumping.current = false
      },
    })
  }

  const { year, lines } = milestones[active]

  return (
    <div ref={ref} className="mx-auto grid max-w-5xl items-center gap-8 md:grid-cols-2 md:gap-12 lg:gap-20">
      {/* Clock: a plain face, the years as its numerals, one hand */}
      <div className="relative mx-auto aspect-square w-full max-w-[320px] rounded-full border-4 border-brand-100 bg-white md:max-w-[460px]">
        <motion.div className="absolute inset-0" style={{ rotate: angle }} aria-hidden="true">
          <div className="absolute bottom-1/2 left-1/2 h-[27%] w-1 -translate-x-1/2 rounded-full bg-brand-500 md:w-1.5" />
        </motion.div>
        <div
          className="absolute left-1/2 top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full bg-brand-500 md:h-5 md:w-5"
          aria-hidden="true"
        />

        {milestones.map((m, i) => (
          <button
            key={m.year}
            type="button"
            onClick={() => goTo(i)}
            aria-label={`Show ${m.year}`}
            aria-pressed={i === active}
            style={yearPosition(i)}
            className={cn(
              'absolute flex h-11 w-16 -translate-x-1/2 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-lg transition-colors duration-300 md:w-20 md:text-xl lg:text-2xl',
              i === active
                ? 'font-bold text-brand-600'
                : 'font-medium text-gray-500 hover:text-brand-600'
            )}
          >
            {m.year}
          </button>
        ))}
      </div>

      {/* The milestone the hand has reached */}
      <div className="text-center md:text-left">
        <div aria-hidden="true">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={year}
              className="h-52 md:h-72"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
            >
              <p className="text-5xl font-bold text-[#0c2d6b] md:text-6xl lg:text-7xl">{year}</p>
              <div className="mt-4 space-y-2 text-lg leading-relaxed text-gray-700 md:mt-6 md:text-xl lg:text-2xl lg:leading-relaxed">
                {lines.map((line) => (
                  <p key={line}>{line}</p>
                ))}
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        <button
          type="button"
          onClick={() => setPlayChoice(!playing)}
          className="inline-flex h-11 cursor-pointer items-center gap-2 text-base font-semibold text-brand-600 hover:text-brand-800"
        >
          {playing ? <Pause className="h-4 w-4" aria-hidden="true" /> : <Play className="h-4 w-4" aria-hidden="true" />}
          {playing ? 'Pause' : 'Play'}
        </button>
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
    <section className="overflow-hidden bg-white py-16 md:py-24">
      <Container>
        <div className="mb-10 text-center md:mb-14">
          <span className="text-sm font-semibold tracking-widest text-brand-500 uppercase">
            Our Journey
          </span>
          <h2 className="mt-3 text-3xl font-bold tracking-tight text-[#0c2d6b] md:text-4xl">
            A Decade of Growth
          </h2>
        </div>
        <ClockTimeline />
      </Container>
    </section>
  )
}
