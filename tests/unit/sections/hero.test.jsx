import { render, screen } from '@testing-library/react'
import Hero from '../../../components/sections/index/hero'
import heroContent from '../../../content/index/hero.json'
import '@testing-library/jest-dom'

describe('Hero section parts', () => {

	it('renders main heading', () => {
		render(<Hero />)
		
		const heading = screen.getByRole('heading', {
			name: /Enzo Vezzaro\./i,
		})
		
		expect(heading).toBeInTheDocument()
	})

	it('renders sub heading', () => {
		render(<Hero />)
		
		const heading = screen.getByRole('heading', {
			name: heroContent.header.usp,
		})
		
		expect(heading).toBeInTheDocument()
	})

})