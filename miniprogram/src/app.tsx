import type { PropsWithChildren } from 'react'
import { GuideProvider } from './state'
import './app.scss'
import './pages.scss'
import './guide.scss'

export default function App({ children }: PropsWithChildren) {
  return <GuideProvider>{children}</GuideProvider>
}
