import type { NavItem } from '@/types/common'

export const mainNavigation: NavItem[] = [
  { label: 'Home', href: '/' },
  { label: 'About Us', href: '/about' },
  {
    label: 'Products',
    href: '/products',
    children: [
      { label: 'Active Pharmaceutical Ingredients', href: '/products?category=api#product-list' },
      { label: 'Sterile APIs', href: '/products?category=sterile#product-list' },
      { label: 'API Intermediates', href: '/products?category=intermediate#product-list' },
      { label: 'Under Development', href: '/products?category=development#product-list' },
    ],
  },
  { label: 'Infrastructure', href: '/infrastructure' },
  { label: 'Quality Assurance', href: '/quality' },
  { label: 'Research & Development', href: '/research' },
]

export const footerQuickLinks: NavItem[] = [
  { label: 'About Us', href: '/about' },
  { label: 'Products', href: '/products' },
  { label: 'Manufacturing', href: '/infrastructure' },
  { label: 'Quality Assurance', href: '/quality' },
  { label: 'Research & Development', href: '/research' },
  { label: 'Global Reach', href: '/global-reach' },
  { label: 'Careers', href: '/careers' },
]

export const footerProductLinks: NavItem[] = [
  { label: 'Active Pharmaceutical Ingredients', href: '/products?category=api#product-list' },
  { label: 'Sterile APIs', href: '/products?category=sterile#product-list' },
  { label: 'API Intermediates', href: '/products?category=intermediate#product-list' },
  { label: 'Under Development', href: '/products?category=development#product-list' },
]
