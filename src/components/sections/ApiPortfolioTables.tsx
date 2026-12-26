import Link from 'next/link'
import { ArrowDown, Check } from 'lucide-react'
import { Container } from '@/components/ui/Container'
import { getProductBySlug } from '@/lib/products'
import { commercialApiSlugs, developmentApiSlugs } from '@/data/apiTables'
import type { Product } from '@/types/product'

type Column = { label: string; has: (product: Product) => boolean }

const specificationColumns: Column[] = [
  { label: 'IH', has: (p) => !!p.pharmacopeia?.includes('IH') },
  { label: 'IP', has: (p) => !!p.pharmacopeia?.includes('IP') },
  { label: 'USP', has: (p) => !!p.pharmacopeia?.includes('USP') },
  { label: 'BP/EP', has: (p) => !!p.pharmacopeia?.some((s) => s === 'BP' || s === 'EP') },
  { label: 'JP', has: (p) => !!p.pharmacopeia?.includes('JP') },
]

const documentationColumns: Column[] = [
  { label: 'WHO', has: (p) => !!p.documentation?.includes('WHO-GMP') },
  { label: 'WC', has: (p) => !!p.documentation?.includes('Written Confirmation') },
  { label: 'DMF', has: (p) => !!p.documentation?.includes('DMF') },
]

function findProducts(slugs: string[]): Product[] {
  return slugs.map((slug) => {
    const product = getProductBySlug(slug)
    if (!product) throw new Error(`API table lists an unknown product: ${slug}`)
    return product
  })
}

const tables = [
  {
    title: 'Commercial APIs',
    products: findProducts(commercialApiSlugs),
    showDocumentation: true,
  },
  {
    title: 'APIs Under Development',
    products: findProducts(developmentApiSlugs),
    showDocumentation: false,
  },
]

const headCell = 'border-b border-r border-gray-300 bg-brand-100 px-2 font-bold text-brand-900'
const bodyCell = 'border-b border-r border-gray-200 px-2 py-2'

function Tick() {
  return (
    <>
      <Check aria-hidden className="mx-auto h-5 w-5 text-brand-500" strokeWidth={3} />
      <span className="sr-only">Yes</span>
    </>
  )
}

/* ─── Full table (large screens) ─── */
function ApiTable({ title, products, showDocumentation }: (typeof tables)[number]) {
  const columns = showDocumentation
    ? [...specificationColumns, ...documentationColumns]
    : specificationColumns

  return (
    <table className="hidden w-full table-fixed border-separate border-spacing-0 border-l border-t border-gray-300 bg-white text-sm lg:table">
      <caption className="sr-only">{title}</caption>
      <colgroup>
        <col className="w-12 xl:w-14" />
        <col />
        <col className="w-44 xl:w-52" />
        {columns.map((column) => (
          <col key={column.label} className="w-[3.5rem] xl:w-[4.25rem]" />
        ))}
        {!showDocumentation && <col className="w-[10.5rem] xl:w-[12.75rem]" />}
      </colgroup>
      <thead className="sticky top-20 z-10">
        <tr>
          <th scope="col" rowSpan={2} className={headCell}>Sr. No.</th>
          <th scope="col" rowSpan={2} className={`${headCell} text-xl`}>{title}</th>
          <th scope="col" rowSpan={2} className={headCell}>End Application</th>
          <th scope="colgroup" colSpan={specificationColumns.length} className={`${headCell} py-2`}>
            Specifications
          </th>
          {showDocumentation ? (
            <th scope="colgroup" colSpan={documentationColumns.length} className={`${headCell} py-2`}>
              Documentation
            </th>
          ) : (
            <th scope="col" rowSpan={2} className={headCell}>Under Development</th>
          )}
        </tr>
        <tr>
          {columns.map((column) => (
            <th key={column.label} scope="col" className={`${headCell} py-1.5 text-xs`}>
              {column.label}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {products.map((product, i) => (
          <tr key={product.slug} className="transition-colors hover:bg-brand-50">
            <td className={`${bodyCell} text-center text-gray-600`}>{i + 1}</td>
            <th scope="row" className={`${bodyCell} px-4 text-left text-base font-semibold text-gray-900`}>
              <Link href={`/products/${product.slug}`} className="hover:text-brand-600 hover:underline">
                {product.name}
              </Link>
            </th>
            <td className={`${bodyCell} text-center text-gray-700`}>{product.endApplication}</td>
            {columns.map((column) => (
              <td key={column.label} className={`${bodyCell} text-center`}>
                {column.has(product) && <Tick />}
              </td>
            ))}
            {!showDocumentation && (
              <td className={`${bodyCell} text-center`}>
                <Tick />
              </td>
            )}
          </tr>
        ))}
      </tbody>
    </table>
  )
}

/* ─── The same rows as a simple list (phones and tablets) ─── */
function ApiList({ title, products }: (typeof tables)[number]) {
  const labels = (columns: Column[], product: Product) =>
    columns.filter((c) => c.has(product)).map((c) => c.label).join(', ')

  return (
    <div className="overflow-hidden rounded-xl border border-gray-300 bg-white lg:hidden">
      <h2 className="bg-brand-100 px-4 py-3 text-lg font-bold text-brand-900">{title}</h2>
      <ol className="divide-y divide-gray-200">
        {products.map((product, i) => {
          const specifications = labels(specificationColumns, product)
          const documents = labels(documentationColumns, product)
          return (
            <li key={product.slug} className="flex gap-3 px-4 py-3">
              <span className="w-6 shrink-0 text-right text-sm leading-6 text-gray-500">{i + 1}</span>
              <div className="min-w-0 text-sm">
                <Link href={`/products/${product.slug}`} className="text-base font-semibold text-gray-900">
                  {product.name}
                </Link>
                <p className="text-gray-600">{product.endApplication}</p>
                {specifications && (
                  <p className="mt-1 text-gray-600">
                    Specifications: <span className="font-semibold text-brand-700">{specifications}</span>
                  </p>
                )}
                {documents && (
                  <p className="text-gray-600">
                    Documentation: <span className="font-semibold text-brand-700">{documents}</span>
                  </p>
                )}
              </div>
            </li>
          )
        })}
      </ol>
    </div>
  )
}

export function ApiPortfolioTables({ listId }: { listId: string }) {
  return (
    <section className="bg-white py-12">
      <Container>
        <div className="mb-6 flex flex-col gap-3 text-sm text-gray-600 lg:flex-row lg:items-center lg:justify-between">
          <p>
            <b>IH</b>: In-House specification · <b>WHO</b>: WHO-GMP · <b>WC</b>: Written Confirmation ·{' '}
            <b>DMF</b>: Drug Master File
          </p>
          <a
            href={`#${listId}`}
            className="inline-flex shrink-0 items-center gap-1.5 font-semibold text-brand-600 hover:text-brand-700"
          >
            Go to product list
            <ArrowDown aria-hidden className="h-4 w-4" />
          </a>
        </div>
        <div className="space-y-10">
          {tables.map((table) => (
            <div key={table.title}>
              <ApiTable {...table} />
              <ApiList {...table} />
            </div>
          ))}
        </div>
      </Container>
    </section>
  )
}
