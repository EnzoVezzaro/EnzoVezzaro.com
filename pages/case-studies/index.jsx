import Color 	from '../../components/utils/page.colors.util'
import ComingSoon from '../../components/sections/comingsoon'

import colors 		from '../../content/case-studies/_colors.json'
import PageHead from '../../components/layout/page-head'

//
export default function CaseStudies({}) {
	return (
		<>	
			<PageHead noindex path="/case-studies" title="Case Studies | Enzo Vezzaro"
        description="Enzo Vezzaro’s case studies are coming soon." />
      <Color colors={colors} />
			<ComingSoon />
		</>
	)
}