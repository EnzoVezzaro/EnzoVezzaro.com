import { fireEvent, render } from '@testing-library/react'
import SetTheme from '../../components/utils/theme.util'

jest.mock('next/router', () => {
	const events = { on: jest.fn(), off: jest.fn() }
	return { useRouter: () => ({ events }) }
})

const originalMatchMedia = window.matchMedia

afterEach(() => {
	jest.restoreAllMocks()
	window.matchMedia = originalMatchMedia
	localStorage.removeItem('theme')
	delete document.documentElement.dataset.theme
})

it('keeps the classic theme switch working without WebGL', () => {
	window.matchMedia = () => ({
		matches: false,
		addEventListener: jest.fn(),
		removeEventListener: jest.fn(),
	})
	const context = jest.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
	const { container } = render(<><canvas id="gradient-canvas" /><SetTheme /></>)

	expect(context).toHaveBeenCalledWith('webgl', { antialias: true })
	expect(document.documentElement.dataset.theme).toBe('light')
	fireEvent.click(container.querySelector('button[data-theme]'))
	expect(document.documentElement.dataset.theme).toBe('dark')
	expect(localStorage.getItem('theme')).toBe('dark')
})
