import Head from 'next/head'
import featured from '../../content/projects/featured.json'

const origin = 'https://enzovezzaro.com'
const image = origin + '/img/night-build/enzo-companion.png'
const person = {
  '@type': 'Person', '@id': origin + '/#enzo', name: 'Enzo Vezzaro',
  jobTitle: 'Software Engineer', url: origin + '/', image,
  homeLocation: { '@type': 'City', name: 'New York City' },
  sameAs: ['https://github.com/EnzoVezzaro', 'https://www.linkedin.com/in/enzo-vezzaro/'],
}
const site = { '@type': 'WebSite', '@id': origin + '/#website', name: person.name, url: person.url, creator: { '@id': person['@id'] } }

export default function PageHead({ path, title, description, noindex = false }) {
  const url = origin + path
  const home = path === '/'
  const page = {
    '@type': home ? 'ProfilePage' : 'CollectionPage',
    '@id': url + '#page', url, name: title, description, inLanguage: 'en',
    isPartOf: { '@id': site['@id'] },
    ...(home ? { mainEntity: { '@id': person['@id'] } } : {}),
    ...(path === '/projects' ? {
      mainEntity: {
        '@type': 'ItemList', name: 'Featured Projects',
        itemListElement: featured.map(({ project: name, description, url }, i) => ({
          '@type': 'ListItem', position: i + 1, name, description, url,
        })),
      },
    } : {}),
  }
  const graph = { '@context': 'https://schema.org', '@graph': [site, person, page] }
  return <Head>
    <title>{title}</title>
    <meta name="description" content={description} />
    <link rel="canonical" href={url} />
    {noindex && <meta name="robots" content="noindex" />}
    <link rel="alternate" type="text/plain" href="/llms.txt" title="Portfolio notes for assistants" />
    <meta property="og:type" content={home ? 'profile' : 'website'} />
    <meta property="og:site_name" content={person.name} />
    <meta property="og:title" content={title} />
    <meta property="og:description" content={description} />
    <meta property="og:url" content={url} />
    <meta property="og:image" content={image} />
    <meta property="og:image:alt" content="Enzo Vezzaro’s illustrated logo" />
    <meta name="twitter:card" content="summary" />
    {!noindex && <script key="identity" type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(graph).replace(/</g, '\\u003c') }} />}
  </Head>
}
