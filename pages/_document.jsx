// Default core packages
import { Html, Head, Main, NextScript } from 'next/document'

/**
 * Load custom scripts in <Head>
 * 
 * @returns <Html>
 */
export default function Document() {
	return (
		<Html lang="en">
			<Head>
				<link rel="apple-touch-icon" sizes="180x180" href="/favicon/apple-touch-icon.png" />
				<link rel="icon" type="image/png" sizes="32x32" href="/favicon/favicon-32x32.png" />
				<link rel="icon" type="image/png" sizes="16x16" href="/favicon/favicon-16x16.png" />
				<link rel="manifest" href="/favicon/site.webmanifest" />
				<link rel="mask-icon" href="/favicon/safari-pinned-tab.svg" color="#5bbad5" />
				<meta name="msapplication-TileColor" content="#da532c" />
				<meta name="theme-color" content="#ffffff" />
				{/* Returning visitors: hide the classic page before paint until the 2027 edition mounts. */}
				<script id="portfolio-edition-restore" dangerouslySetInnerHTML={{__html:`(function () {
					if (location.pathname !== '/') return
					try {
						if (localStorage.getItem('portfolio-edition') !== '2027') return
					} catch (e) { return }

					var root = document.documentElement
					var observer
					function reveal() {
						if (observer) observer.disconnect()
						clearTimeout(timeout)
						window.removeEventListener('load', reveal)
						root.removeAttribute('data-restoring-edition')
					}
					root.setAttribute('data-restoring-edition', '')
					var timeout = setTimeout(reveal, 1200)
					window.addEventListener('load', reveal)
					if (window.MutationObserver) {
						observer = new MutationObserver(function () {
							if (document.querySelector('[data-edition-root]')) {
								observer.disconnect()
								requestAnimationFrame(reveal)
							}
						})
						observer.observe(root, { childList: true, subtree: true })
					}
				})()`}} />
			</Head>
			<body>
				<Main />
				<NextScript />
			</body>
		</Html>
	)
}
