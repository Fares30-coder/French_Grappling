import { APP_STORE_LABEL, APP_STORE_URL } from '@tatamap/shared';
import { Link, Outlet, ScrollRestoration, useLocation } from 'react-router';
import { useOnline } from '../../lib/use-online';
import { LogoMark } from '../../ui/Logo';
import { AdRail } from '../ads/AdRail';
import { isActive, NAV_ITEMS } from './nav';

const focusRing =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand';

/** Top bar: the name and the sections, on tablets and computers (phones get the tab bar). */
function TopBar({ pathname }: { pathname: string }) {
  return (
    <header className="flex h-16 items-center gap-10 border-b border-line px-4 md:h-[72px] md:px-12">
      <Link
        to="/"
        className={`flex items-center gap-2.5 rounded text-ink no-underline ${focusRing}`}
      >
        <LogoMark size={26} />
        <span className="font-display text-[22px]">Tatamap</span>
      </Link>
      <nav aria-label="Navigation principale" className="hidden self-stretch md:flex">
        <ul className="m-0 flex list-none gap-7 p-0">
          {NAV_ITEMS.filter((item) => item.to !== '/').map((item) => {
            const active = isActive(item, pathname);
            return (
              <li key={item.to} className="flex">
                <Link
                  to={item.to}
                  aria-current={active ? 'page' : undefined}
                  className={`flex items-center text-base no-underline ${focusRing} ${
                    active
                      ? 'font-bold text-ink shadow-[inset_0_-3px_0_var(--color-brand)]'
                      : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  {item.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </header>
  );
}

function TabBar({ pathname }: { pathname: string }) {
  return (
    <nav
      aria-label="Navigation principale"
      className="fixed inset-x-0 bottom-0 z-20 flex border-t border-line bg-ground-deep px-3 pt-2 pb-[max(env(safe-area-inset-bottom),12px)] md:hidden"
    >
      {NAV_ITEMS.map((item) => {
        const active = isActive(item, pathname);
        return (
          <Link
            key={item.to}
            to={item.to}
            aria-current={active ? 'page' : undefined}
            className={`flex min-h-13 flex-1 flex-col items-center justify-center gap-1 rounded-md text-xs no-underline ${focusRing} ${
              active ? 'bg-surface font-bold text-brand' : 'text-ink-muted'
            }`}
          >
            {item.icon}
            {item.shortLabel}
          </Link>
        );
      })}
    </nav>
  );
}

/** Shell of the public pages: dark theme, sidebar on desktop, tab bar on phones. */
export function PublicLayout() {
  const { pathname } = useLocation();
  const online = useOnline();
  return (
    // overflow-x-clip: a public page never scrolls sideways, whatever a child does.
    <div className="flex min-h-dvh flex-col overflow-x-clip bg-ground font-sans text-ink antialiased">
      <a
        href="#contenu"
        className="sr-only z-30 rounded-md bg-brand px-4 py-2 font-bold text-on-brand focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Aller au contenu
      </a>
      <TopBar pathname={pathname} />
      {!online && (
        <p
          role="status"
          className="m-0 border-b border-line bg-accent-tint px-4 py-2.5 text-center text-sm text-ink"
        >
          Hors ligne : vérifie ta connexion pour charger les techniques.
        </p>
      )}
      <div className="flex flex-1">
        <div id="contenu" className="min-w-0 flex-1">
          <Outlet />
        </div>
        <AdRail pathname={pathname} />
      </div>
      <footer className="flex flex-wrap gap-x-7 gap-y-2 border-t border-line px-4 py-5 pb-28 text-sm text-ink-muted md:px-12 md:pb-5">
        <Link to="/a-propos" className={`rounded text-ink-muted ${focusRing}`}>
          À propos
        </Link>
        <Link to="/mentions-legales" className={`rounded text-ink-muted ${focusRing}`}>
          Mentions légales
        </Link>
        <Link to="/confidentialite" className={`rounded text-ink-muted ${focusRing}`}>
          Confidentialité
        </Link>
        <Link to="/conditions" className={`rounded text-ink-muted ${focusRing}`}>
          Conditions d'utilisation
        </Link>
        <a href={APP_STORE_URL} className={`rounded text-ink-muted ${focusRing}`}>
          {APP_STORE_LABEL}
        </a>
        <span className="md:ml-auto">
          © {new Date().getFullYear()} Tatamap, créé par Fares Haouari
        </span>
      </footer>
      <TabBar pathname={pathname} />
      <ScrollRestoration />
    </div>
  );
}
