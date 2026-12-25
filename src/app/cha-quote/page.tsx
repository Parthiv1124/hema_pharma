import type { Metadata } from 'next'
import { QuoteForm } from './QuoteForm'

// A private page: a clearing agent (CHA) opens it from the link in our email
// and sends back its freight quotation. It is not in the menu, and search
// engines are told to stay away.
export const metadata: Metadata = {
  title: 'Freight quotation request',
  robots: { index: false, follow: false },
}

export default function ChaQuotePage() {
  return <QuoteForm />
}
