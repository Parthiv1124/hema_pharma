'use client'

import { useRef } from 'react'
import { motion, useInView } from 'framer-motion'
import Image from 'next/image'
import { Container } from '@/components/ui/Container'

const partners = [
  { name: 'Wockhardt', logo: '/partners/wockhardt.png' },
  { name: 'Alkem', logo: '/partners/alkem.png' },
  { name: 'Hetero', logo: '/partners/hetero.png' },
  { name: 'Medley', logo: '/partners/medlet.png' },
  { name: 'Morepen', logo: '/partners/morepen.png' },
  { name: 'Dr. Reddy\'s', logo: '/partners/dr reddy.png' },
  { name: 'Intas', logo: '/partners/intas.png' },
  { name: 'Lupin', logo: '/partners/lupin.png' },
  { name: 'Windlas', logo: '/partners/windlas.jpg' },
  { name: 'Troikaa', logo: '/partners/troikka.png' },
  { name: 'Laurus Labs', logo: '/partners/laurus.png' },
  { name: 'Jubilant Ingrevia', logo: '/partners/jubiliant.png' },
  { name: 'Aristo', logo: '/partners/aristo.png' },
  { name: 'Aarti Drugs', logo: '/partners/aarti drugs.png' },
  { name: 'Ajanta Pharma', logo: '/partners/ajanta.jpg' },
  { name: 'Albert David', logo: '/partners/albert david.png' },
  { name: 'Themis', logo: '/partners/themis.png' },
  { name: 'Macleods', logo: '/partners/macleods.png' },
  { name: 'Eris', logo: '/partners/eris.png' },
  { name: 'Ind-Swift', logo: '/partners/ind swift.png' },
  { name: 'Akums', logo: '/partners/Akums_Logo.jpg' },
  { name: 'Optimus', logo: '/partners/optimus.jpeg' },
  { name: 'Laborate', logo: '/partners/laborate.png' },
  { name: 'Piramal', logo: '/partners/piramal.png' },
  { name: 'FDC', logo: '/partners/fdc.png' },
  { name: 'Synokem', logo: '/partners/synokem.jpg' },
  { name: 'Innova Captab', logo: '/partners/innova captab.png' },
  { name: 'Bal Pharma', logo: '/partners/bal pharma.png' },
  { name: 'Glenmark', logo: '/partners/glenmark.png' },
  { name: 'Cadila Pharmaceuticals', logo: '/partners/cadila.png' },
  { name: 'Emcure', logo: '/partners/emcure.png' },
  { name: 'Zuventus Healthcare', logo: '/partners/zuventus.png' },
  { name: 'Alembic', logo: '/partners/alembic.png' },
  { name: 'United Bioceuticals', logo: '/partners/united-bioceuticals.png' },
  { name: 'Rivpra', logo: '/partners/rivpra.png' },
  { name: 'Encore', logo: '/partners/encore.png' },
  { name: 'Tirupati', logo: '/partners/tirupati.png' },
  { name: 'Centaur', logo: '/partners/centaur.png' },
  { name: 'Mascot', logo: '/partners/mascot.png' },
  { name: 'Biodeal Pharmaceuticals', logo: '/partners/biodeal.png' },
  { name: 'Caplin Point Laboratories', logo: '/partners/caplin-point.png' },
  { name: 'Healers Pharmaceuticals', logo: '/partners/healers.png' },
  { name: 'Heal', logo: '/partners/heal.png' },
  { name: 'Ciron Drugs', logo: '/partners/ciron.png' },
  { name: 'Athens Life Sciences', logo: '/partners/athens.png' },
  { name: 'Zenfold', logo: '/partners/zenfold.png' },
  { name: 'Mars Therapeutics', logo: '/partners/mars.png' },
  { name: 'Srini', logo: '/partners/srini.png' },
  { name: 'Corona', logo: '/partners/corona.png' },
  { name: 'AMI Lifesciences', logo: '/partners/ami.png' },
  { name: 'Sunglow', logo: '/partners/sunglow.png' },
  { name: 'Finecure Pharmaceuticals', logo: '/partners/finecure.png' },
  { name: 'Logos Pharma', logo: '/partners/logos.png' },
  { name: 'Scott Edil', logo: '/partners/scott-edil.png' },
  { name: 'Health Biotech', logo: '/partners/health-biotech.png' },
  { name: 'Zeelab Pharmacy', logo: '/partners/zeelab.png' },
  { name: 'Stallion Laboratories', logo: '/partners/stallion.png' },
  { name: 'Gracure Pharmaceuticals', logo: '/partners/gracure.png' },
  { name: 'Globela Pharma', logo: '/partners/globela.png' },
  { name: 'Murli Krishna Pharma', logo: '/partners/murli-krishna.png' },
  { name: 'Ultra Drugs', logo: '/partners/ultra-drugs.png' },
  { name: 'Edkem Pharmaceuticals', logo: '/partners/edkem.png' },
  { name: 'Rapross', logo: '/partners/rapross.png' },
  { name: 'Ear India Overseas', logo: '/partners/ear-india.png' },
  { name: 'Sapphire Lifesciences', logo: '/partners/sapphire.png' },
  { name: 'Copmed', logo: '/partners/copmed.png' },
  { name: 'Zota Healthcare', logo: '/partners/zota.png' },
]

// Each marquee row shows its own half of the partners
const half = Math.ceil(partners.length / 2)
const partnerRows = [partners.slice(0, half), partners.slice(half)]

function MarqueeRow({ items, reverse = false }: { items: typeof partners; reverse?: boolean }) {
  return (
    <div className="group flex overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_10%,black_90%,transparent)]">
      <div
        className={`flex shrink-0 gap-6 py-4 ${reverse ? 'animate-marquee-reverse' : 'animate-marquee'} group-hover:[animation-play-state:paused]`}
      >
        {/* Render twice for seamless loop */}
        {[...items, ...items].map((partner, i) => (
          <div
            key={`${partner.name}-${i}`}
            className="flex h-16 w-44 shrink-0 items-center justify-center rounded-xl px-4 grayscale transition-all duration-300 hover:grayscale-0 hover:-translate-y-0.5 hover:bg-white/80 bg-white/60 backdrop-blur-md border border-white/80"
            style={{ boxShadow: '0 2px 8px rgba(14,64,143,0.05)' }}
          >
            <Image
              src={partner.logo}
              alt={partner.name}
              width={140}
              height={48}
              className="object-contain max-h-10 w-auto"
              unoptimized
            />
          </div>
        ))}
      </div>
    </div>
  )
}

export function PartnerLogos() {
  const ref = useRef<HTMLElement>(null)
  const inView = useInView(ref, { once: true, margin: '-10%' })

  return (
    <section
      ref={ref}
      className="relative overflow-hidden pt-6 pb-16 bg-[#f0f9ff]"
    >
      {/* Subtle hex pattern */}
      <div className="pointer-events-none absolute inset-0 hex-pattern-blue opacity-30" aria-hidden="true" />
      <Container>
        <motion.div
          className="text-center"
          initial={{ opacity: 0, y: 20 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.5 }}
        >
          <span className="text-sm font-semibold tracking-widest text-brand-500 uppercase">
            Trusted By
          </span>
          <h2 className="mt-3 text-2xl font-bold tracking-tight text-[#0c2d6b]">
            Our Partners
          </h2>
        </motion.div>
      </Container>

      <motion.div
        className="mt-10 space-y-4"
        initial={{ opacity: 0 }}
        animate={inView ? { opacity: 1 } : {}}
        transition={{ duration: 0.6, delay: 0.3 }}
      >
        <MarqueeRow items={partnerRows[0]} />

        {/* Hexagonal separator between rows */}
        <div className="flex items-center justify-center gap-2 py-1" aria-hidden="true">
          <div className="h-px flex-1 max-w-24 bg-gradient-to-r from-transparent to-brand-200" />
          <svg className="h-4 w-4" viewBox="0 0 100 100">
            <polygon points="50,5 95,27.5 95,72.5 50,95 5,72.5 5,27.5" fill="#008cc9" opacity="0.2" />
          </svg>
          <svg className="h-3 w-3" viewBox="0 0 100 100">
            <polygon points="50,5 95,27.5 95,72.5 50,95 5,72.5 5,27.5" fill="#FBBF24" opacity="0.35" />
          </svg>
          <svg className="h-4 w-4" viewBox="0 0 100 100">
            <polygon points="50,5 95,27.5 95,72.5 50,95 5,72.5 5,27.5" fill="#008cc9" opacity="0.2" />
          </svg>
          <div className="h-px flex-1 max-w-24 bg-gradient-to-l from-transparent to-brand-200" />
        </div>

        <MarqueeRow items={partnerRows[1]} reverse />
      </motion.div>
    </section>
  )
}
