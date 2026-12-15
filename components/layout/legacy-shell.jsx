import { Analytics } from '@vercel/analytics/react'
import { LazyMotion, domAnimation } from 'framer-motion'
import SetGridGap from '../utils/set.grid.util'
import Layout from './layout'

export default function LegacyShell({ children }) {
  return (
    <LazyMotion features={domAnimation}>
      <Layout>
        {children}
        <SetGridGap />
        <Analytics />
      </Layout>
    </LazyMotion>
  )
}
