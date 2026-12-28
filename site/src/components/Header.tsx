import { useEffect, useState } from 'react';
import { ChevronDown, Globe, LogIn, Menu, Moon, Sun, X } from 'lucide-react';
import type { Locale, SiteCopy } from '../i18n/translations';
import { ChoiceMenu, IconButton, button } from './ui/Controls';
import { docs, home, type DocPage } from './links';

export default function Header({
  locale,
  nav,
  docPage,
}: {
  locale: Locale;
  nav: SiteCopy['nav'];
  docPage?: DocPage;
}) {
  const inDocs = docPage !== undefined;
  const prefix = inDocs ? home(locale) : '';
  const [expanded, setExpanded] = useState(false);
  const [section, setSection] = useState('overview');
  useEffect(() => {
    if (inDocs) return;
    const update = () => {
      const current = ['validator', 'install'].find((id) => {
        const section = document.getElementById(id);
        return section && section.getBoundingClientRect().top <= 120;
      });
      const bottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 1;
      setSection(bottom ? 'validator' : (current ?? 'overview'));
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    return () => window.removeEventListener('scroll', update);
  }, [inDocs]);
  function toggleTheme() {
    const dark = document.documentElement.classList.toggle('dark');
    try {
      localStorage.setItem('theme', dark ? 'dark' : 'light');
    } catch {
      /* Private browsing */
    }
  }
  const links = (
    <>
      {(['overview', 'install', 'validator'] as const).map((key) => (
        <a
          key={key}
          href={prefix + '#' + key}
          aria-current={!inDocs && section === key ? 'location' : undefined}
          className="flex items-center py-2 hover:text-ink aria-[current=location]:text-accent"
        >
          {nav[key]}
        </a>
      ))}
      <a
        href={docs(locale)}
        className="flex items-center py-2 hover:text-ink aria-[current=page]:text-accent"
        aria-current={inDocs ? 'page' : undefined}
      >
        {nav.docs}
      </a>
    </>
  );
  return (
    <header
      className="sticky top-0 z-30 border-b bg-paper/95 backdrop-blur"
      onKeyDown={(e) => {
        if (e.key === 'Escape') setExpanded(false);
      }}
    >
      <div className="shell flex h-16 items-center justify-between gap-1 min-[370px]:gap-3 md:h-[72px]">
        <a
          className="flex items-center gap-1 whitespace-nowrap text-[13px] min-[370px]:gap-2 min-[370px]:text-base font-bold tracking-tight sm:text-[18px]"
          href={prefix + '#overview'}
          onClick={() => setExpanded(false)}
        >
          <img data-navbar-mark src="/mark.svg" className="size-7 min-[370px]:size-8 sm:size-9" alt="" />
          <span>
            SATUSEHAT <span className="font-medium text-subtle">MCP</span>
          </span>
        </a>
        <nav
          id="navigation"
          onClick={() => setExpanded(false)}
          className={
            (expanded ? 'flex' : 'hidden') +
            ' absolute inset-x-0 top-full flex-col border-b bg-paper px-5 py-3 text-sm font-medium text-subtle shadow-md lg:static lg:flex lg:flex-row lg:gap-6 lg:border-0 lg:bg-transparent lg:p-0 lg:shadow-none xl:gap-8'
          }
        >
          {links}
        </nav>
        <div className="flex items-center gap-0.5 sm:gap-2">
          <ChoiceMenu
            label={nav.language}
            value={locale}
            trigger={
              <button aria-label={nav.language} className={button('ghost', 'h-9 gap-1.5 px-1.5 text-ink')}>
                <Globe size={16} className="hidden sm:block" />
                {locale.toUpperCase()}
                <ChevronDown size={13} />
              </button>
            }
            items={[
              { value: 'en', label: 'English' },
              { value: 'id', label: 'Indonesia' },
            ]}
            onChange={(lang) => {
              if (lang !== 'id' && lang !== 'en') return;
              if (locale !== lang)
                location.assign((inDocs ? docs(lang, docPage) : home(lang)) + location.hash);
            }}
          />
          <div className="hidden h-5 w-px bg-line sm:block" />
          <IconButton aria-label={nav.theme} onClick={toggleTheme}>
            <Moon size={18} className="text-ink dark:hidden" />
            <Sun size={18} className="hidden text-ink dark:block" />
          </IconButton>
          <a
            href="/login/"
            aria-label={nav.signIn}
            className={button('outline', 'h-9 shrink-0 whitespace-nowrap px-2.5 sm:px-3')}
          >
            <LogIn size={16} aria-hidden="true" />
            <span className="hidden min-[420px]:inline">{nav.signIn}</span>
          </a>
          <IconButton
            className="lg:hidden"
            aria-label="Menu"
            aria-expanded={expanded}
            aria-controls="navigation"
            onClick={() => setExpanded(!expanded)}
          >
            {expanded ? <X size={20} /> : <Menu size={20} />}
          </IconButton>
        </div>
      </div>
    </header>
  );
}
