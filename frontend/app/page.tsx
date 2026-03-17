import Link from 'next/link'

export default function Home() {
  return (
    <main className="min-h-screen p-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-4xl font-bold mb-8">Vertical Video CMS</h1>
        <nav className="space-y-4">
          <div>
            <h2 className="text-2xl font-semibold mb-4">CMS</h2>
            <ul className="space-y-2">
              <li><Link href="/cms/social-ingest" className="text-blue-600 hover:underline">Social Ingest</Link></li>
              <li><Link href="/cms/ai-generator" className="text-blue-600 hover:underline">AI Video Generator</Link></li>
              <li><Link href="/cms/videos" className="text-blue-600 hover:underline">Video Library</Link></li>
              <li><Link href="/cms/playlists" className="text-blue-600 hover:underline">Playlists</Link></li>
            </ul>
          </div>
          <div>
            <h2 className="text-2xl font-semibold mb-4">Demo</h2>
            <ul className="space-y-2">
              <li><Link href="/demo" className="text-blue-600 hover:underline">Demo Pages</Link></li>
            </ul>
          </div>
        </nav>
      </div>
    </main>
  )
}
