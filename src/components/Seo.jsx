import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'

const SITE = 'https://rentmagnify.com'

function setMeta(selector, attr, value) {
  let el = document.head.querySelector(selector)
  if (!el) {
    el = document.createElement(selector.startsWith('link') ? 'link' : 'meta')
    const [, key, name] = selector.match(/\[(\w+)="([^"]+)"\]/)
    el.setAttribute(key, name)
    document.head.appendChild(el)
  }
  el.setAttribute(attr, value)
}

// Per-page title, description, canonical URL and robots directive.
// Updates the tags index.html already ships instead of adding duplicates.
// Link-preview bots don't run JavaScript, so they always see the site-wide
// preview tags in index.html; Google does run it and sees these.
export default function Seo({ title, description, path = '/', noindex = false }) {
  useEffect(() => {
    const fullTitle = title ? `${title} | RentMagnify` : 'RentMagnify: See Real Rents, Share What You Pay'
    document.title = fullTitle
    if (description) setMeta('meta[name="description"]', 'content', description)
    setMeta('link[rel="canonical"]', 'href', `${SITE}${path}`)
    setMeta('meta[property="og:url"]', 'content', `${SITE}${path}`)
    setMeta('meta[name="robots"]', 'content', noindex ? 'noindex, nofollow' : 'index, follow')
  }, [title, description, path, noindex])
  return null
}

// Title + description for every public page, keyed by URL path.
const PAGES = {
  '/': {
    description: 'Compare real rents near you on a free, anonymous, ad-free map. See what renters actually pay, check affordability, and get help negotiating your lease.',
  },
  '/map': {
    title: 'Rent Map: Compare Real Rents Near You',
    description: 'Browse real, renter-reported rents on an interactive map. Filter by price, bedrooms and amenities to see what a fair rent looks like in your neighborhood.',
  },
  '/submit': {
    title: 'Share Your Rent Anonymously',
    description: 'Anonymously share what you pay in rent to help other renters compare fair prices. Takes about a minute. Submissions are reviewed before appearing on the map.',
  },
  '/negotiate': {
    title: 'Rent Negotiation Tool',
    description: 'Enter your lease details to get a free, tailored outline for negotiating your rent with your landlord.',
  },
  '/affordability': {
    title: 'Rent Affordability Calculator',
    description: 'Enter your income to see how much rent you can afford, and how many current listings fall within your range.',
  },
  '/about': {
    title: 'About',
    description: 'RentMagnify is a consumer-first, ad-free tool that brings transparency to rental markets using community submissions and public data.',
  },
  '/privacy': { title: 'Privacy Policy', description: 'How RentMagnify collects, uses and protects your information.' },
  '/terms': { title: 'Terms of Service', description: 'The terms that govern your use of RentMagnify.' },
}

export function RouteSeo() {
  const { pathname } = useLocation()
  const path = pathname === '/share' ? '/submit' : pathname.replace(/\/+$/, '') || '/'
  const page = PAGES[path]
  if (path.startsWith('/admin')) return <Seo title="Admin" path={path} noindex />
  if (!page) return <Seo title="Page not found" path={path} noindex />
  return <Seo title={page.title} description={page.description} path={path} />
}
