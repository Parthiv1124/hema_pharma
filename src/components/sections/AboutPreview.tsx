'use client'

import { useRef } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { motion, useInView } from 'framer-motion'
import { ArrowRight } from 'lucide-react'
import { Container } from '@/components/ui/Container'

/* ── Shared content for both desktop + mobile ── */
function TextBlock({ inView }: { inView: boolean }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      animate={inView ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
    >
      <span className="text-sm font-semibold tracking-widest text-brand-500 uppercase">
        About Us
      </span>
      <h2 className="mt-4 text-3xl font-bold tracking-tight text-[#0c2d6b] md:text-4xl">
        Pioneering API Excellence Since 2012
      </h2>
      <div className="mt-6 space-y-4 text-base leading-relaxed text-gray-600">
        <p>
          Hema Pharmaceuticals Pvt. Ltd. is a leading manufacturer of active
          pharmaceutical ingredients (APIs) established in 2012. With over a
          decade of expertise, we deliver high-quality API bulk drugs meeting
          the stringent standards of the global healthcare market.
        </p>
        <p>
          Our commitment to excellence and innovation drives us to continuously
          improve our processes. We specialize in sterile injectable grade APIs,
          chiral reaction chemistry, and enzymatic separation.
        </p>
      </div>
      <Link
        href="/about"
        className="mt-8 inline-flex items-center gap-2 font-semibold text-brand-500 transition-colors hover:text-brand-600"
      >
        Learn more about us
        <ArrowRight className="h-4 w-4" />
      </Link>
    </motion.div>
  )
}

function HexImage() {
  return (
    <motion.div className="relative">
      <div
        className="relative h-[340px] w-[340px] md:h-[420px] md:w-[420px]"
        style={{
          clipPath: 'polygon(50% 0%, 100% 25%, 100% 75%, 50% 100%, 0% 75%, 0% 25%)',
          background: 'linear-gradient(135deg, #dbeafe 0%, #bfdbfe 50%, #93c5fd 100%)',
        }}
      >
        <Image
          src="/images/facility-exterior.jpg"
          alt="Hema Pharmaceuticals manufacturing facility in Ankleshwar"
          fill
          sizes="(min-width: 768px) 420px, 340px"
          className="object-cover"
        />
      </div>
      {/* Gold hex border ring */}
      <svg className="absolute inset-0 h-full w-full pointer-events-none" viewBox="0 0 420 420">
        <polygon
          points="210,8 405,108 405,312 210,412 15,312 15,108"
          fill="none"
          stroke="#FBBF24"
          strokeWidth="2"
          opacity="0.3"
        />
        <polygon
          points="210,20 393,114 393,306 210,400 27,306 27,114"
          fill="none"
          stroke="#008cc9"
          strokeWidth="1"
          opacity="0.15"
        />
      </svg>
      <div className="absolute -bottom-4 left-1/2 h-8 w-[80%] -translate-x-1/2 rounded-full bg-brand-900/10 blur-xl" />
    </motion.div>
  )
}

const glassStyle = {
  background: 'rgba(255,255,255,0.82)',
  backdropFilter: 'blur(16px)',
  WebkitBackdropFilter: 'blur(16px)',
  border: '1px solid rgba(255,255,255,0.9)',
} as const

/* ── Main export ── */
export function AboutPreview() {
  const sectionRef = useRef<HTMLElement>(null)
  const inView = useInView(sectionRef, { once: true, margin: '-10%' })

  return (
    <section ref={sectionRef} className="relative [overflow-x:clip] py-16 bg-white overflow-hidden">
      {/* Floating decorative hexagons */}
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        <svg className="absolute top-8 right-[8%] h-16 w-16 animate-hex-float opacity-[0.06]" viewBox="0 0 100 100">
          <polygon points="50,5 95,27.5 95,72.5 50,95 5,72.5 5,27.5" fill="none" stroke="#008cc9" strokeWidth="2.5" />
        </svg>
        <svg className="absolute bottom-12 left-[5%] h-12 w-12 animate-hex-float-reverse opacity-[0.08]" viewBox="0 0 100 100">
          <polygon points="50,5 95,27.5 95,72.5 50,95 5,72.5 5,27.5" fill="#FBBF24" opacity="0.3" />
        </svg>
        <svg className="absolute top-1/2 left-[2%] h-8 w-8 animate-hex-float opacity-[0.10]" viewBox="0 0 100 100">
          <polygon points="50,5 95,27.5 95,72.5 50,95 5,72.5 5,27.5" fill="#008cc9" opacity="0.2" />
        </svg>
      </div>

      <Container>
        <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-20">
          <TextBlock inView={inView} />

          {/* Right column — hex + static badges */}
          <motion.div
            className="relative flex items-center justify-center overflow-visible"
            initial={{ opacity: 0, y: 30 }}
            animate={inView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.6, delay: 0.3, ease: [0.16, 1, 0.3, 1] }}
          >
            <HexImage />

            {/* Right badge */}
            <div
              className="absolute -right-4 top-[88px] min-w-[134px] rounded-xl px-4 py-3 shadow-lg"
              style={glassStyle}
            >
              <p className="text-xs font-bold text-[#0c2d6b]">257 MT</p>
              <p className="text-[10px] font-medium text-gray-500">Annual API Production Capacity</p>
            </div>

            {/* Left badge */}
            <div
              className="absolute -left-4 bottom-16 min-w-[134px] rounded-xl px-4 py-3 shadow-lg"
              style={glassStyle}
            >
              <p className="text-xs font-bold text-[#0284c7]">40+ Markets</p>
              <p className="text-[10px] font-medium text-gray-500">Global Reach</p>
            </div>
          </motion.div>
        </div>
      </Container>
    </section>
  )
}
