import type { ReactNode } from 'react'

/* Illustrations for the milestone card, one per year. Drawn as SVG so they stay sharp at any size. */

const INK = '#12386f'
const PALE = '#dcebf7'
const SKY = '#8fc3e8'
const TEAL = '#45c7c4'

type Spot = { x: number; y: number; s?: number }
const at = ({ x, y, s = 1 }: Spot) => `translate(${x} ${y}) scale(${s})`

function Molecule({ x, y, s }: Spot) {
  return (
    <g transform={at({ x, y, s })} stroke="#7fd0e6" strokeWidth="2" fill="none" opacity="0.8">
      <path d="M0-22 19-11 19 11 0 22-19 11-19-11ZM0-15 13-8M13 8 0 15M-13-8v16M19-11 38-22M-19 11-36 22M0-22v-18" />
      <g fill="#7fd0e6" stroke="none">
        <circle cx="38" cy="-22" r="5" />
        <circle cx="-36" cy="22" r="5" />
        <circle cx="0" cy="-40" r="4.5" />
        <circle cx="19" cy="11" r="3.5" />
        <circle cx="-19" cy="-11" r="3.5" />
      </g>
    </g>
  )
}

function Flask({ x, y, s, liquid = TEAL }: Spot & { liquid?: string }) {
  return (
    <g transform={at({ x, y, s })}>
      <path d="M-8-62v24L-27-5q-4 8 5 8h44q9 0 5-8L8-38v-24Z" fill="#fff" />
      <path d="M-17-22-27-5q-4 8 5 8h44q9 0 5-8L17-22Z" fill={liquid} stroke="none" />
      <path d="M-8-62v24L-27-5q-4 8 5 8h44q9 0 5-8L8-38v-24ZM-12-62h24" fill="none" />
      <g fill="#fff" stroke="none">
        <circle cx="-6" cy="-10" r="3" />
        <circle cx="7" cy="-14" r="2" />
      </g>
    </g>
  )
}

function RoundFlask({ x, y, s }: Spot) {
  return (
    <g transform={at({ x, y, s })}>
      <path d="M34 3V-92M20 3h30M34-70H7" fill="none" />
      <path d="M-6-76v26a24 24 0 1 0 12 0v-26Z" fill="#fff" />
      <path d="M-23.8-30a24 24 0 1 0 47.6 0q-12 6-23.8 0t-23.8 0Z" fill={TEAL} stroke="none" />
      <path d="M-6-76v26a24 24 0 1 0 12 0v-26ZM-10-76h20" fill="none" />
      <circle cx="-7" cy="-16" r="3" fill="#fff" stroke="none" />
      <circle cx="7" cy="-20" r="2" fill="#fff" stroke="none" />
    </g>
  )
}

function Reactor({ x, y, s }: Spot) {
  return (
    <g transform={at({ x, y, s })}>
      <path d="M-18 0v-14M18 0v-14M0-92v-14M-8-106H8" fill="none" />
      <rect x="-25" y="-92" width="50" height="80" rx="20" fill="#fff" />
      <path d="M-25-46h50v14a20 20 0 0 1-20 20H-5a20 20 0 0 1-20-20Z" fill={SKY} stroke="none" />
      <rect x="-25" y="-92" width="50" height="80" rx="20" fill="none" />
      <path d="M-25-68h50" fill="none" />
      <circle cx="0" cy="-54" r="7" fill="#fff" />
      <path d="M0-54 4-58" fill="none" />
    </g>
  )
}

function Building({ x, y, s }: Spot) {
  return (
    <g transform={at({ x, y, s })}>
      <rect x="0" y="-78" width="54" height="78" fill={PALE} />
      <rect x="-48" y="-48" width="62" height="48" fill="#fff" />
      <path d="M-4-78h62M-52-48h66" fill="none" />
      <g fill={SKY} strokeWidth="1.5">
        <path d="M10-66h34v9H10ZM22-46h24v9H22ZM22-28h24v9H22ZM-40-38h16v10h-16ZM-16-38H0v10h-16Z" />
        <path d="M-30-18h20V0h-20ZM-20-18V0" fill={PALE} />
      </g>
    </g>
  )
}

/** A planned building: dashed outline with a plus sign */
function Extension({ x, y, s }: Spot) {
  return (
    <g transform={at({ x, y, s })}>
      <rect x="0" y="-62" width="50" height="62" fill="rgba(255,255,255,.55)" strokeDasharray="6 5" />
      <path d="M25-42v22M14-31h22" fill="none" stroke={TEAL} strokeWidth="5" />
    </g>
  )
}

function Chimney({ x, y, s }: Spot) {
  return (
    <g transform={at({ x, y, s })}>
      <path d="M-7 0-5-60H5L7 0Z" fill="#fff" />
      <path d="M-6-40H6M-6-46H6" fill="none" />
      <path d="M0-68q-8-10 2-18t0-16" fill="none" stroke="#bfe3f3" strokeWidth="4" opacity=".7" />
    </g>
  )
}

function CheckMark({ x, y, s }: Spot) {
  return (
    <g transform={at({ x, y, s })}>
      <circle r="17" fill={TEAL} />
      <path d="M-8 0-2 7 9-7" fill="none" stroke="#fff" strokeWidth="4.5" />
    </g>
  )
}

function Paper({ x, y, s, lines = 4 }: Spot & { lines?: number }) {
  return (
    <g transform={at({ x, y, s })}>
      <path d="M-36-100h54l18 18V0h-72Z" fill="#fff" />
      <path d="M18-100v18h18" fill={PALE} />
      {Array.from({ length: lines }, (_, i) => (
        <path key={i} d={`M-24 ${-70 + i * 14}h${i % 2 ? 36 : 46}`} stroke={SKY} strokeWidth="4" fill="none" />
      ))}
    </g>
  )
}

function Certificate({ x, y, s }: Spot) {
  return (
    <g transform={at({ x, y, s })}>
      <rect x="-70" y="-98" width="140" height="98" rx="6" fill="#fff" />
      <rect x="-61" y="-89" width="122" height="80" rx="3" fill="none" stroke={SKY} strokeWidth="1.8" />
      <path d="M-32-72h64" strokeWidth="6" fill="none" />
      <path d="M-44-54h88M-34-41h68" stroke={SKY} strokeWidth="4" fill="none" />
      <path d="M32-14 24 20l14-8 14 8-8-34Z" fill={TEAL} />
      <circle cx="38" cy="-20" r="17" fill="#fff" />
      <path d="M30-20l6 7 11-14" stroke={TEAL} strokeWidth="4" fill="none" />
    </g>
  )
}

function Globe({ x, y, s }: Spot) {
  return (
    <g transform={at({ x, y, s })}>
      <circle r="52" fill="#fff" />
      <path d="M-52 0H52M0-52V52M-44-27q44 18 88 0M-44 27q44-18 88 0" fill="none" stroke={SKY} strokeWidth="2.5" />
      <ellipse rx="25" ry="52" fill="none" stroke={SKY} strokeWidth="2.5" />
      <circle r="52" fill="none" />
    </g>
  )
}

function Shield({ x, y, s }: Spot) {
  return (
    <g transform={at({ x, y, s })}>
      <path d="M0-46 36-34v28Q36 26 0 42-36 26-36-6v-28Z" fill={TEAL} />
      <path d="M-15-3-4 9 17-14" fill="none" stroke="#fff" strokeWidth="7" />
    </g>
  )
}

function Crane({ x, y, s }: Spot) {
  return (
    <g transform={at({ x, y, s })}>
      <path d="M-7 0v-128M7 0v-128M-7-10 7-28-7-46 7-64-7-82 7-100-7-118M-34-128H66M0-150 62-128M0-150-30-128M0-150v22M54-128v34" fill="none" />
      <path d="M-36-128h18v14h-18Z" fill={TEAL} />
      <rect x="42" y="-94" width="24" height="12" fill="#fff" />
    </g>
  )
}

function Microscope({ x, y, s }: Spot) {
  return (
    <g transform={at({ x, y, s })}>
      <path d="M4-76q46 14 28 64" fill="none" strokeWidth="13" />
      <path d="M4-76q46 14 28 64" fill="none" stroke="#fff" strokeWidth="8" />
      <rect x="-40" y="-12" width="88" height="12" rx="5" fill="#fff" />
      <rect x="-36" y="-34" width="46" height="8" rx="3" fill={TEAL} />
      <g transform="rotate(-24 -6 -70)">
        <rect x="-15" y="-106" width="20" height="56" rx="5" fill="#fff" />
        <rect x="-12" y="-120" width="14" height="14" rx="3" fill={PALE} />
        <rect x="-11" y="-50" width="12" height="12" rx="2" fill={SKY} />
      </g>
    </g>
  )
}

function TestTubes({ x, y, s }: Spot) {
  return (
    <g transform={at({ x, y, s })}>
      {[-15, 0, 15].map((dx) => (
        <g key={dx} transform={`translate(${dx} 0)`}>
          <path d="M-5-40v31a5 5 0 0 0 10 0v-31Z" fill="#fff" />
          <path d="M-5-22v13a5 5 0 0 0 10 0v-13Z" fill={TEAL} stroke="none" />
          <path d="M-5-40v31a5 5 0 0 0 10 0v-31Z" fill="none" />
        </g>
      ))}
      <path d="M-27-28h54M-27 2h54M-24-28V2M24-28V2" fill="none" />
    </g>
  )
}

const scenes: Record<number, ReactNode> = {
  2012: (
    <>
      <Molecule x={84} y={74} s={1.05} />
      <Flask x={112} y={186} s={1.25} />
      <RoundFlask x={216} y={186} s={1.35} />
      <Flask x={286} y={186} s={0.7} liquid={SKY} />
    </>
  ),
  2015: (
    <>
      <Molecule x={82} y={60} s={0.85} />
      <Chimney x={138} y={112} s={0.9} />
      <Building x={104} y={186} s={1.2} />
      <TestTubes x={206} y={184} s={1} />
      <RoundFlask x={262} y={186} s={1.2} />
    </>
  ),
  2017: (
    <>
      <Molecule x={46} y={48} s={0.6} />
      <Certificate x={176} y={176} s={1.3} />
    </>
  ),
  2020: (
    <>
      <Molecule x={62} y={60} s={0.75} />
      <Globe x={146} y={120} s={1.3} />
      <Shield x={222} y={142} s={1.15} />
    </>
  ),
  2021: (
    <>
      <Crane x={246} y={186} s={1} />
      <Building x={112} y={186} s={1.45} />
    </>
  ),
  2022: (
    <>
      <Molecule x={58} y={48} s={0.6} />
      <Reactor x={82} y={186} s={0.95} />
      <Reactor x={152} y={186} s={1.15} />
      <g fill={TEAL}>
        <path d="M206 186v-34h20v34ZM234 186v-58h20v58ZM262 186v-84h20v84Z" />
      </g>
      <path d="M204 126 236 100 252 108 288 68M288 68h-15M288 68v15" fill="none" strokeWidth="4" />
    </>
  ),
  2023: (
    <>
      <Molecule x={48} y={50} s={0.65} />
      <Microscope x={124} y={186} s={1.15} />
      <Paper x={236} y={186} s={1.15} />
      <CheckMark x={274} y={82} />
    </>
  ),
  2024: (
    <>
      <Molecule x={58} y={56} s={0.7} />
      <g transform="rotate(-7 120 186)">
        <Paper x={126} y={184} s={1.2} />
      </g>
      <Paper x={196} y={186} s={1.35} lines={5} />
      <CheckMark x={246} y={150} s={1.3} />
    </>
  ),
  2026: (
    <>
      <Molecule x={56} y={52} s={0.65} />
      <Building x={82} y={186} s={1.15} />
      <Extension x={150} y={186} s={1.15} />
      <Paper x={262} y={186} s={1} />
      <CheckMark x={294} y={98} s={0.95} />
    </>
  ),
}

export function TimelineArt({ year }: { year: number }) {
  const id = `timeline-art-${year}`
  return (
    <svg viewBox="0 0 330 220" preserveAspectRatio="xMidYMid slice" className="block h-full w-full" aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#0b2a55" />
          <stop offset="1" stopColor="#1f7ea1" />
        </linearGradient>
      </defs>
      <rect width="330" height="220" fill={`url(#${id})`} />
      <path d="M232 0h98v220H140Z" fill="#cfe2f1" />
      <g stroke={INK} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
        <path d="M22 187h286" fill="none" />
        {scenes[year]}
      </g>
    </svg>
  )
}
