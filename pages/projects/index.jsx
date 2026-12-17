import PageHead from '../../components/layout/page-head'
// Sections
import GitRecentProjects from '../../components/sections/projects/recent'
import FeaturedProjects from '../../components/sections/projects/featured'

import Color  from '../../components/utils/page.colors.util'

import settings from '../../content/_settings.json'
import colors from '../../content/projects/_colors.json'

//
export default function Projects({ user, repos }) {
	return (
		<>
        <PageHead path="/projects" title="Software Projects | Enzo Vezzaro"
          description="Enzo Vezzaro’s project archive includes Patria Segura RD, GamePeer JS and other web applications and open-source projects." />
        <Color colors={colors} />
		<FeaturedProjects />
		{user.length > 0 && repos.length > 0 && <GitRecentProjects user={user} repos={repos} />}
		</>
	)
}

// This gets called on every request
export async function getServerSideProps({ res }) {

	res.setHeader(
		'Cache-Control',
		'public, s-maxage=600, stale-while-revalidate=59'
	)

  // Keep the hand-picked archive available when GitHub rate-limits the feed.
  const endpoint = `https://api.github.com/users/${settings.username.github}`
  try {
    const [profile, list] = await Promise.all([endpoint, endpoint + '/repos'].map(async url => {
      const response = await fetch(url, { signal: AbortSignal.timeout(5000) })
      if (!response.ok) throw new Error('GitHub HTTP ' + response.status)
      return response.json()
    }))
    if (!profile.login || !Array.isArray(list)) throw new Error('Invalid GitHub feed')
    const { login, name, avatar_url, html_url } = profile
    const repos = list.sort((a, b) => Date.parse(b.pushed_at) - Date.parse(a.pushed_at))
      .slice(0, 8).filter(repo => !repo.topics?.includes('github-config'))
      .map(({ name, description, html_url, language, watchers, homepage, topics = [], pushed_at }) =>
        ({ name, description, html_url, language, watchers, homepage, topics, pushed_at }))
    return { props: { user: [{ login, name, avatar_url, html_url }], repos } }
  } catch (error) {
    console.warn('Recent repositories unavailable:', error.message)
    return { props: { user: [], repos: [] } }
  }
}
