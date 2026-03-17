'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState, useCallback, useEffect, useRef } from 'react';

const CMS_LINKS = [
  { href: '/cms/videos', label: 'Video Library' },
  { href: '/cms/playlists', label: 'Playlists' },
  { href: '/cms/ai-generator', label: 'AI Generator' },
  { href: '/cms/social-ingest', label: 'Social Ingest' },
];

const DEMO_LINKS = [
  { href: '/demo/player', label: 'Article' },
  { href: '/demo/carousel', label: 'Carousel' },
];

function NavLink({
  href,
  children,
  isActive,
  className = '',
}: {
  href: string;
  children: React.ReactNode;
  isActive: boolean;
  className?: string;
}) {
  return (
    <Link
      href={href}
      className={`min-h-[44px] min-w-[44px] inline-flex items-center justify-center px-3 py-2.5 text-sm font-medium rounded-md transition-colors touch-manipulation ${
        isActive
          ? 'bg-blue-100 text-blue-900'
          : 'text-gray-700 hover:text-gray-900 hover:bg-gray-100'
      } ${className}`}
    >
      {children}
    </Link>
  );
}

export default function GlobalNav() {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const [demoOpen, setDemoOpen] = useState(false);
  const demoRef = useRef<HTMLDivElement>(null);

  const isActive = useCallback(
    (path: string) => pathname === path || (pathname?.startsWith(path + '/') ?? false),
    [pathname]
  );

  const isDemoActive = DEMO_LINKS.some(({ href }) => isActive(href));

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (demoRef.current && !demoRef.current.contains(e.target as Node)) setDemoOpen(false);
    };
    document.addEventListener('click', close);
    return () => document.removeEventListener('click', close);
  }, []);

  useEffect(() => {
    if (menuOpen) document.body.style.overflow = 'hidden';
    else document.body.style.overflow = '';
    return () => { document.body.style.overflow = ''; };
  }, [menuOpen]);

  return (
    <nav className="bg-white border-b border-gray-200 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex items-center justify-between h-14 sm:h-16">
          <div className="flex items-center gap-4 sm:gap-6 min-w-0">
            <Link
              href="/"
              className="text-lg sm:text-xl font-bold text-gray-900 truncate shrink-0 min-h-[44px] min-w-[44px] flex items-center"
            >
              Vertical Video CMS
            </Link>
            <div className="hidden lg:flex items-center gap-0.5 flex-wrap">
              {CMS_LINKS.map(({ href, label }) => (
                <NavLink key={href} href={href} isActive={isActive(href)}>
                  {label}
                </NavLink>
              ))}
            </div>
          </div>

          <div className="hidden lg:flex items-center gap-0.5 shrink-0">
            {/* Demo dropdown */}
            <div className="relative" ref={demoRef}>
              <button
                type="button"
                onClick={() => setDemoOpen((o) => !o)}
                className={`min-h-[44px] min-w-[44px] inline-flex items-center justify-center px-3 py-2.5 text-sm font-medium rounded-md transition-colors touch-manipulation ${
                  isDemoActive ? 'bg-blue-100 text-blue-900' : 'text-gray-700 hover:text-gray-900 hover:bg-gray-100'
                }`}
              >
                Demo
                <svg className="ml-1 w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </button>
              {demoOpen && (
                <div className="absolute right-0 top-full mt-0.5 py-1 w-44 bg-white rounded-lg border border-gray-200 shadow-lg">
                  {DEMO_LINKS.map(({ href, label }) => (
                    <Link
                      key={href}
                      href={href}
                      onClick={() => setDemoOpen(false)}
                      className={`block px-4 py-2.5 text-sm font-medium rounded-md mx-1 ${
                        isActive(href) ? 'bg-blue-100 text-blue-900' : 'text-gray-700 hover:bg-gray-100'
                      }`}
                    >
                      {label}
                    </Link>
                  ))}
                </div>
              )}
            </div>
            <Link
              href="/cms/settings"
              className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center px-2.5 py-2.5 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-md transition-colors touch-manipulation"
              aria-label="Settings"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
            </Link>
          </div>

          <button
            type="button"
            onClick={() => setMenuOpen((o) => !o)}
            className="lg:hidden min-h-[44px] min-w-[44px] flex items-center justify-center rounded-md text-gray-600 hover:bg-gray-100 hover:text-gray-900 touch-manipulation"
            aria-expanded={menuOpen}
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          >
            {menuOpen ? (
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            ) : (
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            )}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      <div
        className={`lg:hidden overflow-hidden transition-[height,opacity] duration-200 ease-out ${
          menuOpen ? 'max-h-[80vh] opacity-100' : 'max-h-0 opacity-0'
        }`}
      >
        <div className="border-t border-gray-200 bg-gray-50 px-4 py-3 space-y-1 max-h-[70vh] overflow-y-auto">
          <div className="text-xs font-semibold text-gray-500 uppercase tracking-wider pt-1 pb-2">CMS</div>
          {CMS_LINKS.map(({ href, label }) => (
            <NavLink key={href} href={href} isActive={isActive(href)} className="w-full justify-start rounded-lg">
              {label}
            </NavLink>
          ))}
          <div className="text-xs font-semibold text-gray-500 uppercase tracking-wider pt-4 pb-2">Demo</div>
          {DEMO_LINKS.map(({ href, label }) => (
            <NavLink key={href} href={href} isActive={isActive(href)} className="w-full justify-start rounded-lg">
              {label}
            </NavLink>
          ))}
          <div className="text-xs font-semibold text-gray-500 uppercase tracking-wider pt-4 pb-2">Settings</div>
          <NavLink href="/cms/settings" isActive={isActive('/cms/settings')} className="w-full justify-start rounded-lg">
            Carousel &amp; Advertising
          </NavLink>
        </div>
      </div>
    </nav>
  );
}
