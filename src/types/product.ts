export type ProductCategory = 'api' | 'sterile' | 'intermediate' | 'development'

export type TherapeuticArea =
  | 'antihistamine'
  | 'antifungal'
  | 'cardiovascular'
  | 'antidiabetic'
  | 'oncology'
  | 'respiratory'
  | 'dermatology'
  | 'anticoagulant'
  | 'anti-infective'
  | 'gastrointestinal'
  | 'musculoskeletal'
  | 'urology'
  | 'cns'
  | 'other'

export type ProductDocument = 'WHO-GMP' | 'Written Confirmation' | 'DMF'

export interface Product {
  slug: string
  name: string
  casNumber: string
  category: ProductCategory
  therapeuticArea: TherapeuticArea
  grade: 'sterile' | 'non-sterile' | 'both'
  description: string
  molecularFormula?: string
  molecularWeight?: string
  /** End application as printed in the company brochure */
  endApplication?: string
  /** Available specifications; 'IH' is an in-house specification */
  pharmacopeia?: string[]
  /** Regulatory documentation available for this product */
  documentation?: ProductDocument[]
  /** Parent API this intermediate is used to synthesise (intermediates only) */
  parentApi?: string
  available: boolean
}

export interface ProductCategoryInfo {
  value: ProductCategory
  label: string
  count: number
}

export interface TherapeuticAreaInfo {
  value: TherapeuticArea
  label: string
  count: number
}
