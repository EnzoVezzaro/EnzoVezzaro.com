import PageHead from '../../components/layout/page-head'

import Recent 		from '../../components/sections/articles/recent'

import Color 	from '../../components/utils/page.colors.util'

import colors 		from '../../content/articles/_colors.json'
import settings 	from '../../content/_settings.json'

//
export default function Articles({ mediumArticles }) {
	return (
		<>
			<PageHead path="/articles" title="Articles on Software and AI | Enzo Vezzaro"
        description="Enzo Vezzaro writes about peer-to-peer games, tools for coding agents and what he learns building them." />
      <Color colors={colors} />
			<Recent mediumArticles={mediumArticles}/>
		</>
	)
}

// This gets called on every request
export async function getServerSideProps({ res }) {
  res.setHeader(
    'Cache-Control',
    'public, s-maxage=600, stale-while-revalidate=59'
  );

  const mediumAccounts = settings.username.medium;

  // Fetch the data for all accounts
  const mediumRSS = await Promise.all(
    mediumAccounts.map(account => 
      fetch(`https://api.rss2json.com/v1/api.json?rss_url=https://medium.com/feed/${account}`, { signal: AbortSignal.timeout(5000) })
        .then(response => response.ok ? response.json() : null)
        .catch(error => {
          console.error(`Failed to fetch Medium RSS for ${account}:`, error);
          return null; // In case of error, return null for that account
        })
    )
  );

  const mediumArticles = mediumRSS.flatMap(rss => Array.isArray(rss?.items) ? rss.items : [])
    .filter(article => article?.title && /^https:\/\//.test(article.link))
    .map(article => ({ ...article, categories: Array.isArray(article.categories) ? article.categories : [] }))

  // Sort articles by pubDate in descending order (newest first)
  const sortedArticles = mediumArticles.sort((a, b) => {
    const dateA = new Date(a.pubDate);
    const dateB = new Date(b.pubDate);
    return dateB - dateA; // Compare dates in descending order
  });

  // Return sorted articles as props
  return { 
    props: { mediumArticles: sortedArticles } 
  };
}

