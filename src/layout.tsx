import { Suspense, useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { LazyMotion, MotionConfig, domAnimation, m } from 'motion/react';
import { Home, Compass, Library, Heart, History, Trophy, Medal, UserRound, Settings, Info, Menu, Search, Bell, PanelLeftClose, PanelLeftOpen, X, Download } from 'lucide-react';
import { games } from './games';
import { developerPortfolio } from './developer';
import { usePlayer } from './storage';
import { usePwa } from './pwa';

const navigation = [
  ['/', 'Home', Home], ['/explore','Explore',Compass], ['/library','Game library',Library],
  ['/favorites','Favorites',Heart], ['/recent','Recently played',History],
  ['/leaderboard','Leaderboard',Trophy], ['/achievements','Achievements',Medal],
  ['/profile','Player profile',UserRound], ['/downloads','Downloads',Download], ['/settings','Settings',Settings], ['/about','About ARCVEX',Info],
] as const;

function Brand({ mobile = false, compact = false }: {mobile?:boolean;compact?:boolean}) {
  const asset = mobile || compact ? 'mark' : 'logo';
  const width = asset === 'mark' ? 34 : 171;
  return <Link to="/" className={mobile ? 'brand mobile-brand' : 'brand'} aria-label="ARCVEX home">
    <img className="brand-dark" src={`/brand/arcvex-${asset}-dark.svg`} width={width} height="32" alt=""/>
    <img className="brand-light" src={`/brand/arcvex-${asset}-light.svg`} width={width} height="32" alt=""/>
    {!mobile && !compact && <span>Enter. Play. Repeat.</span>}
  </Link>;
}

function Navigation({ items = navigation, onSelect }: { items?: ReadonlyArray<(typeof navigation)[number]>; onSelect?: () => void }) {
  return <>{items.map(([path,label,Icon]) => <NavLink key={path} to={path} end onClick={onSelect} title={label}><Icon size={19}/><span>{label}</span></NavLink>)}</>;
}

export function Layout() {
  const location = useLocation();
  const firstLocation = useRef(location.key);
  const navigate = useNavigate();
  const [collapsed,setCollapsed] = useState(false);
  const [query,setQuery] = useState('');
  const dialog = useRef<HTMLDialogElement>(null);
  const notifications = useRef<HTMLDialogElement>(null);
  const { name, avatar, preferences, achievements, sessions } = usePlayer(state => state.data);
  const storageNotice = usePlayer(state => state.notice);
  const pwa = usePwa();
  const game = games.find(item => location.pathname === `/games/${item.id}` || location.pathname === `/games/${item.id}/play`);
  const title = game?.name ?? navigation.find(([path]) => path === location.pathname)?.[1] ?? 'ARCVEX';
  const path = location.pathname;
  const [systemMotion,setSystemMotion] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
  const reduced = preferences.reducedMotion || systemMotion;
  useEffect(() => {
    const media = matchMedia('(prefers-reduced-motion: reduce)');
    const change = () => setSystemMotion(media.matches);
    media.addEventListener('change',change);
    return () => media.removeEventListener('change',change);
  },[]);
  useEffect(() => {
    document.documentElement.dataset.theme = preferences.theme;
    document.documentElement.dataset.motion = reduced ? 'reduced' : 'full';
  },[preferences.theme,reduced]);
  useEffect(() => {
    document.title = `${title} · ARCVEX`;
    window.scrollTo(0,0);
  },[path,title]);
  const unlocked = achievements.filter(item => item.progress === 1);
  const hasNotifications = Boolean(pwa.update || pwa.install || unlocked.length);
  const visibleNavigation = navigation.filter(([route]) => {
    if (route === '/recent') return sessions.length > 0;
    if (route === '/leaderboard') return sessions.some(session => session.score !== undefined);
    if (route === '/achievements') return achievements.length > 0;
    return true;
  });
  return <MotionConfig reducedMotion={reduced ? 'always' : 'never'}><LazyMotion features={domAnimation}><div className={`shell ${collapsed ? 'collapsed' : ''}`}>
    <a className="skip" href="#main-content">Skip to content</a>
    <aside className="rail">
      <Brand compact={collapsed}/>
      <nav aria-label="Main navigation"><Navigation items={visibleNavigation}/></nav>
      <button className="icon collapse" aria-label={collapsed ? 'Expand navigation' : 'Collapse navigation'} onClick={() => setCollapsed(!collapsed)}>{collapsed ? <PanelLeftOpen size={19}/> : <PanelLeftClose size={19}/>}</button>
    </aside>
    <div className="workspace">
      <header className="topbar">
        <Brand mobile/>
        <span className="current-page">{title}</span>
        <form className="global-search" role="search" onSubmit={event => {event.preventDefault(); navigate(query.trim() ? `/library?${new URLSearchParams({q:query.trim()})}` : '/library');}}>
          <input aria-label="Global game search" type="search" placeholder="Search games" value={query} onChange={event => setQuery(event.target.value)}/><button className="icon" aria-label="Submit game search" type="submit"><Search size={18}/></button>
        </form>
        {hasNotifications && <button className="icon notify" aria-label="Notifications" onClick={() => notifications.current?.showModal()}><Bell size={20}/><i/></button>}
        <Link className="top-profile" to="/profile" aria-label={`${name}, player profile`}><span className="avatar" data-avatar={avatar}><UserRound size={17}/></span><span>{name}</span></Link>
      </header>
      <main id="main-content" tabIndex={-1}>
        {storageNotice && <p className="notice" role="status">{storageNotice}</p>}
        {pwa.offline && <p className="notice" role="status">Offline mode</p>}
        <Suspense fallback={<div role="status" className="skeleton">Loading page…</div>}>
          <m.div key={path} initial={reduced || firstLocation.current === location.key ? false : {opacity:0,y:5}} animate={{opacity:1,y:0}} transition={{duration:reduced ? 0 : 0.19}}><Outlet/></m.div>
        </Suspense>
      </main>
      <footer className="site-footer">
        <a href={developerPortfolio}>Designed &amp; Developed by Krushna Kale</a>
        <p>An Independent Gaming Project &middot; ARCVEX</p>
      </footer>
    </div>
    <nav className="bottom-nav" aria-label="Mobile navigation"><Navigation items={navigation.slice(0,4)}/><button aria-label="More navigation" onClick={() => dialog.current?.showModal()}><Menu size={20}/><span>More</span></button></nav>
    <dialog className="drawer" ref={dialog} aria-labelledby="menu-title"><div className="section-heading"><h2 id="menu-title">More</h2><button className="icon" aria-label="Close menu" onClick={() => dialog.current?.close()}><X size={20}/></button></div><nav aria-label="More navigation"><Navigation items={visibleNavigation.slice(4)} onSelect={() => dialog.current?.close()}/></nav></dialog>
    <dialog ref={notifications} aria-labelledby="notifications-title"><div className="section-heading"><h2 id="notifications-title">Notifications</h2><button className="icon" aria-label="Close notifications" onClick={() => notifications.current?.close()}><X size={20}/></button></div>
      {pwa.update && <p><button onClick={pwa.applyUpdate}>Update ARCVEX</button></p>}
      {pwa.install && <p><button onClick={pwa.install}>Install ARCVEX</button></p>}
      {unlocked.length > 0 && <ul className="data-list">{unlocked.slice(-5).reverse().map(item => <li key={`${item.game}:${item.id}`}>Unlocked {item.id}</li>)}</ul>}
      {!pwa.update && !pwa.install && unlocked.length === 0 && <p>No notifications yet.</p>}
    </dialog>
  </div></LazyMotion></MotionConfig>;
}
