import { getDictionary } from '@/content'
import { getCopy } from '@/content/partner'
import { excerptOf, type Post } from './blog'
import { href, type Locale, type PageKey } from './i18n'
import { seoText } from './seo'
import { siteConfig } from './site-config'

/** Structured data reflects ONLY existing, currently offered services. No fabricated ratings, prices or cases. */
export type PublicSeoPage = Exclude<PageKey, 'privacy' | 'legal'>
const orgId = `${siteConfig.url}/#organization`
const websiteId = `${siteConfig.url}/#website`

function service(id: string, name: string, serviceType: string, url: string, audience: string, description: string) {
  return {
    '@type': 'Service', '@id': id, name, serviceType, url, description: description.replace(/\s+/g, ' ').trim(),
    provider: { '@id': orgId }, audience: { '@type': 'Audience', audienceType: audience },
  }
}

export function seoJsonLd(locale: Locale, page: PublicSeoPage) {
  const url = `${siteConfig.url}${href(locale, page)}`
  const meta = seoText(locale, page)
  const dict = getDictionary(locale)
  const copy = getCopy(locale)
  const pageNames: Record<PublicSeoPage, string> = {
    home: dict.nav.items.home,
    agencies: dict.nav.items.agencies,
    brands: dict.nav.items.brands,
    training: dict.nav.items.training,
    blog: dict.nav.items.blog,
    about: dict.nav.items.about,
    contact: dict.nav.items.contact,
    subscribe: dict.nav.items.subscribe,
  }
  const nodes: Record<string, unknown>[] = []
  if (page === 'home') {
    nodes.push({
      '@type': 'Organization', '@id': orgId, name: siteConfig.name,
      url: siteConfig.url, logo: { '@type': 'ImageObject', url: `${siteConfig.url}/og/adelier-logo-square.png`, width: 512, height: 512 },
      description: seoText(locale, 'home').description,
      // The website owner confirmed this mailbox. Do not invent other contact details.
      ...(siteConfig.email.placeholder ? {} : { email: siteConfig.email.value }),
      // Do not add a physical address, founder history or business registration data without verification.
    })
    nodes.push({
      '@type': 'WebSite', '@id': websiteId, name: siteConfig.name,
      url: siteConfig.url, inLanguage: ['en', 'pl', 'de'], publisher: { '@id': orgId },
      // No SearchAction: the website does not have a native search function.
    })
  }
  if (page !== 'home') {
    nodes.push({
      '@type': 'BreadcrumbList', '@id': `${url}#breadcrumb`,
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: dict.nav.items.home, item: `${siteConfig.url}${href(locale, 'home')}` },
        { '@type': 'ListItem', position: 2, name: pageNames[page], item: url },
      ],
    })
  }
  const webPage: Record<string, unknown> = {
    '@type': page === 'contact' ? 'ContactPage' : page === 'about' ? 'AboutPage' : page === 'blog' ? 'CollectionPage' : 'WebPage',
    '@id': `${url}#webpage`, url, name: meta.title, description: meta.description,
    inLanguage: locale, isPartOf: { '@id': websiteId }, about: { '@id': orgId },
    ...(page === 'home' ? {} : { breadcrumb: { '@id': `${url}#breadcrumb` } }),
  }
  if (page === 'brands') {
    nodes.push(service(`${url}#ppc-management`, 'Amazon PPC Management', 'Amazon PPC campaign management', url, 'Consumer brands and e-commerce teams', copy.brands.ppc.paragraphs.join(' ')))
    nodes.push(service(`${url}#ppc-training`, 'Amazon PPC Training', 'Practical Amazon PPC training', url, 'Brand and e-commerce teams', copy.brands.training.paragraphs.join(' ')))
    webPage.mainEntity = [{ '@id': `${url}#ppc-management` }, { '@id': `${url}#ppc-training` }]
  }
  if (page === 'agencies') {
    nodes.push(service(`${url}#white-label-ppc`, 'White-label PPC Management', 'White-label Amazon PPC campaign delivery', url, 'Marketing and media agencies', copy.agencies.ways.models[0].paragraphs.join(' ')))
    nodes.push(service(`${url}#dedicated-specialist`, 'Dedicated PPC Specialist', 'Dedicated Amazon PPC specialist capacity', url, 'Marketing and media agencies', copy.agencies.ways.models[1].paragraphs.join(' ')))
    webPage.mainEntity = [{ '@id': `${url}#white-label-ppc` }, { '@id': `${url}#dedicated-specialist` }]
  }
  if (page === 'training') {
    nodes.push(service(`${url}#training`, 'Amazon PPC Training', 'Practical Amazon PPC training', url, 'Brand and agency teams', [...copy.training.hero.paragraphs, copy.training.hero.standalone].join(' ')))
    webPage.mainEntity = { '@id': `${url}#training` }
  }
  nodes.push(webPage)
  return { '@context': 'https://schema.org', '@graph': nodes }
}

/** BlogPosting for one article. Author and publisher are the company; no person is named because none is published. */
export function articleJsonLd(post: Post) {
  const dict = getDictionary(post.locale)
  const url = `${siteConfig.url}${href(post.locale, 'blog', `/${post.slug}`)}`
  const blogUrl = `${siteConfig.url}${href(post.locale, 'blog')}`
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BreadcrumbList', '@id': `${url}#breadcrumb`,
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: dict.nav.items.home, item: `${siteConfig.url}${href(post.locale, 'home')}` },
          { '@type': 'ListItem', position: 2, name: dict.nav.items.blog, item: blogUrl },
          { '@type': 'ListItem', position: 3, name: post.title, item: url },
        ],
      },
      {
        '@type': 'BlogPosting', '@id': `${url}#article`, mainEntityOfPage: url, url,
        headline: post.title, description: post.seo?.description ?? excerptOf(post),
        inLanguage: { pl: 'pl-PL', en: 'en-GB', de: 'de-DE' }[post.locale as string] ?? post.locale,
        datePublished: post.published, dateModified: post.modified, articleSection: post.category,
        keywords: post.seo?.keywords.join(', '),
        image: { '@type': 'ImageObject', url: `${siteConfig.url}${post.cover.src}`, width: post.cover.width, height: post.cover.height, caption: post.cover.alt },
        author: { '@type': 'Organization', '@id': orgId, name: siteConfig.name },
        // The Organization node is only emitted on the homepage, so a bare @id would not resolve on an article page.
        publisher: {
          '@type': 'Organization', '@id': orgId, name: siteConfig.name, url: siteConfig.url,
          logo: { '@type': 'ImageObject', url: `${siteConfig.url}/og/adelier-logo-square.png`, width: 512, height: 512 },
        },
        isPartOf: { '@type': 'Blog', '@id': `${blogUrl}#blog`, url: blogUrl },
        breadcrumb: { '@id': `${url}#breadcrumb` },
      },
    ],
  }
}
