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
				<script id="portfolio-edition-restore" dangerouslySetInnerHTML={{__html:`try{if(localStorage.getItem('portfolio-edition')==='2027'){var d=document.documentElement;d.setAttribute('data-restoring-edition','');var done,reveal=function(){if(done)return;done=1;d.removeAttribute('data-restoring-edition')};if(window.MutationObserver){new MutationObserver(function(_,obs){if(document.querySelector('[data-edition-root]')){obs.disconnect();requestAnimationFrame(reveal)}}).observe(d,{childList:true,subtree:true});}window.addEventListener('load',reveal,{once:true});setTimeout(reveal,1200);} }catch(e){document.documentElement.removeAttribute('data-restoring-edition')}`}} />
			</Head>
			<body>
				<Main />
				<NextScript />
			</body>
		</Html>
	)
}
