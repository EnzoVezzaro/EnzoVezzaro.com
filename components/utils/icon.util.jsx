// Core packages
import { useEffect, useState } from 'react'

// Font Awesome packages
const { library } = require('@fortawesome/fontawesome-svg-core')
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { far } from '@fortawesome/free-regular-svg-icons'
import { fas } from '@fortawesome/free-solid-svg-icons'
import { fab } from '@fortawesome/free-brands-svg-icons'
// Load icons into
library.add(far, fas, fab)

// FA5/Pro names used in content -> FA6 free equivalents.
const aliases = {
	airplay: 'display',
	window: 'window-maximize',
	'layer-plus': 'layer-group',
	'solar-system': 'sun',
	mailbox: 'envelope',
	// Non-FA brand-ish names used in content
	web3: 'cube',
}

// Icons that only exist in solid (not regular) in FA6 free.
const solidOnly = new Set(['cubes', 'cube'])

function normalizeType(type, name) {
	// 'fad'/'fat' (duotone/thin) are Pro prefixes not bundled here; fall back to solid.
	if (type === 'fad' || type === 'fat') return 'fas'
	// Some icons were authored as 'far' but only ship in solid.
	if (type === 'far' && solidOnly.has(name)) return 'fas'
	return type
}

/**
 * Icon factory utility.
 * Generates icon JSX and returns it. Keeps all icon packages isolated in here
 *
 * @param 	{array} icon request props [ iconType, iconKey ]
 * @returns {jsx} 	<Icon />
 */
export default function Icon({ icon }) {
	const [iconType, iconKey] = icon
	const [stateIconKey, setIconKey] = useState(iconKey)

	useEffect(() => { setIconKey(iconKey) }, [iconKey])

	const name = aliases[stateIconKey] || stateIconKey
	const type = normalizeType(iconType, name)
	if (!type || !name) return null

	return <FontAwesomeIcon icon={[type, name]} />
}
