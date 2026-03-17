import type { Metadata } from 'next'
import './globals.css'
import { Providers } from './providers'
import GlobalNav from '@/components/GlobalNav'

export const metadata: Metadata = {
  title: 'Vertical Video CMS',
  description: 'Hearst Magazines Vertical Video Platform',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body>
        <Providers>
          <GlobalNav />
          {children}
        </Providers>
      </body>
    </html>
  )
}
