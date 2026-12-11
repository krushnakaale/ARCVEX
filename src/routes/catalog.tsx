import { useLayoutEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, ChevronLeft, ChevronRight, Grid2X2, Heart, List, Monitor, Keyboard, Smartphone } from 'lucide-react';
import { m } from 'motion/react';
import { artwork, games, type Game } from '../games';
import { useGameStatus, useOfflineRefresh } from '../distribution/status';
import { DistributionActions } from '../distribution/actions';
import { getRelease } from '../games/registry';
import { toggleFavorite, usePlayer } from '../storage';

function Favorite({ game, text = false }: { game: Game; text?:boolean }) {
  const active = usePlayer(state => state.data.favorites.includes(game.id));
  const ready = usePlayer(state => state.ready);
  return <button className={text ? 'button' : 'icon favorite'} type="button" aria-label={`Favorite ${game.name}`} aria-pressed={active} disabled={!ready} onClick={() => void toggleFavorite(game.id)}><Heart size={17} fill={active ? 'currentColor' : 'none'} />{text && (active ? 'Remove favorite' : 'Add to favorites')}</button>;
}

export function GameGrid({ items, list = false, previews = false }: { items: readonly Game[]; list?: boolean; previews?: boolean }) {
  return <div className={list ? 'game-grid list' : 'game-grid'}>{items.map(game => <m.article key={game.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="game-tile">
    <Link className="cover" to={`/games/${game.id}`} aria-label={`Details for ${game.name}`} style={{ '--cover-color': coverColors[game.id] } as React.CSSProperties}>
      {previews ? <img src={`/previews/${game.id}.webp`} alt="" width="640" height="400" loading="lazy" /> :
        <img src={artwork(game)} srcSet={`${artwork(game, 'thumb')} 320w, ${artwork(game)} 640w`} sizes={list ? '150px' : '(max-width: 620px) 48vw, (max-width: 850px) 24vw, 20vw'} alt="" width="640" height="400" loading="lazy" />}
      <span className="status"><GameStatus id={game.id}/></span>
    </Link>
    <div className="tile-info"><div><Link to={`/games/${game.id}`}><h3>{game.name}</h3></Link><p>{game.genre} <span aria-hidden="true">·</span> {game.dimension}</p></div><Favorite game={game} /></div>
  </m.article>)}</div>;
}

function GameStatus({id}: {id:string}) { return <>{useGameStatus(id)}</>; }

const coverColors: Record<Game['id'], string> = { galaxy:'#34275c', racing:'#592d2d', maze:'#183751', snake:'#173d36', tictactoe:'#214660', tetris:'#532d59', chess:'#493c31', runner:'#40235e' };
const featured = games.slice(0, 3);

function Hero({ game, children, detail = false }: { game: Game; children: React.ReactNode; detail?: boolean }) {
  return <section className={`hero ${detail ? 'detail-hero' : ''}`} style={{ '--cover-color': coverColors[game.id] } as React.CSSProperties}>
    <img className="hero-image" key={game.id} src={artwork(game, 'wide')} srcSet={`${artwork(game)} 640w, ${artwork(game, 'wide')} 1536w`} sizes="(max-width: 700px) 100vw, 85vw" alt="" width="1536" height="960" fetchPriority="high" />
    <div className="hero-content"><div className="hero-meta"><span className="status"><GameStatus id={game.id}/></span><span>{game.genre} · {game.dimension}</span></div>
      <h1>{game.name}</h1><p>{game.description}</p>{children}
    </div>
    <span className="art-label">Concept artwork</span>
  </section>;
}

export function Home() {
  useOfflineRefresh();
  const [slide, setSlide] = useState(0);
  const game = featured[slide];
  const { sessions, progress, favorites } = usePlayer(state => state.data);
  const recent = [...sessions].sort((a,b) => b.time - a.time);
  const recentGames = [...new Set(recent.map(session => session.game))].flatMap(id => games.filter(item => item.id === id)).slice(0, 4);
  const resume = recentGames.filter(item => getRelease(item.id).runtime?.resumeSaved !== false && Object.hasOwn(progress, item.id));
  const genres = new Set(games.filter(item => favorites.includes(item.id) || recentGames.includes(item)).map(item => item.genre));
  const suggested = games.filter(item => genres.has(item.genre) && !favorites.includes(item.id) && !recentGames.includes(item)).slice(0, 4);
  return <>
    <Hero game={game}><Link className="button primary" to={`/games/${game.id}`}>View game <ArrowRight size={17} /></Link></Hero>
    <div className="carousel"><div className="dots">{featured.map((item,index) => <button key={item.id} aria-label={`Show ${item.name}`} aria-pressed={index === slide} onClick={() => setSlide(index)} />)}</div><div className="inline"><button className="icon" aria-label="Previous game" onClick={() => setSlide((slide + featured.length - 1) % featured.length)}><ChevronLeft size={19}/></button><button className="icon" aria-label="Next game" onClick={() => setSlide((slide + 1) % featured.length)}><ChevronRight size={19}/></button></div></div>
    {resume.length > 0 && <section className="shelf"><h2>Continue playing</h2><GameGrid items={resume}/></section>}
    {recentGames.length > 0 && <section className="shelf"><div className="section-heading"><h2>Recently played</h2><span>{sessions.length} sessions</span></div><GameGrid items={recentGames}/></section>}
    <section className="shelf"><div className="section-heading"><h2>Discover games</h2><Link to="/library">Browse library <ArrowRight size={16}/></Link></div><GameGrid items={games.slice(0,4)}/></section>
    {suggested.length > 0 && <section className="shelf"><h2>Recommended for you</h2><GameGrid items={suggested}/></section>}
    <section className="shelf"><div className="section-heading"><h2>Featured gameplay</h2><Link to="/explore">Explore <ArrowRight size={16}/></Link></div><GameGrid items={games.slice(4)} previews/></section>
  </>;
}

export function Catalog({ mode = 'library' }: { mode?: 'library' | 'explore' | 'favorites' | 'recent' }) {
  useOfflineRefresh();
  const [search, setSearch] = useSearchParams();
  const data = usePlayer(state => state.data);
  const [genre, setGenre] = useState('All');
  const [dimension, setDimension] = useState('All');
  const [difficulty, setDifficulty] = useState('All');
  const [sort, setSort] = useState('featured');
  const [onlyFavorite, setOnlyFavorite] = useState(false);
  const [list, setList] = useState(false);
  const query = search.get('q') ?? '';
  const recent = new Map<string, number>();
  for (const session of data.sessions) recent.set(session.game, Math.max(recent.get(session.game) ?? 0, session.time));
  const items = games.filter(game =>
    (!onlyFavorite && mode !== 'favorites' || data.favorites.includes(game.id)) &&
    (mode !== 'recent' || recent.has(game.id)) &&
    (genre === 'All' || game.genre === genre) &&
    (dimension === 'All' || game.dimension === dimension) &&
    (difficulty === 'All' || game.difficulty === difficulty) &&
    `${game.name} ${game.genre}`.toLowerCase().includes(query.trim().toLowerCase()));
  if (sort === 'name') items.sort((a,b) => a.name.localeCompare(b.name));
  if (sort === 'recent' || mode === 'recent' && sort === 'featured') items.sort((a,b) => (recent.get(b.id) ?? 0) - (recent.get(a.id) ?? 0));
  const title = { library: 'Game library', explore: 'Explore', favorites: 'Favorites', recent: 'Recently played' }[mode];
  return <section className="page"><h1>{title}</h1>
    <div className="filter-bar">
      <label>Search games<input type="search" value={query} onChange={event => setSearch(event.target.value ? {q:event.target.value} : {}, {replace:true})} placeholder="Title or genre" /></label>
      <Filter title="Genre" value={genre} change={setGenre} options={[...new Set(games.map(game => game.genre))]}/>
      <Filter title="Dimension" value={dimension} change={setDimension} options={['2D','3D']}/>
      <Filter title="Difficulty" value={difficulty} change={setDifficulty} options={['Easy','Medium','Hard']}/>
      <label>Sort<select value={sort} onChange={event => setSort(event.target.value)}><option value="featured">Featured</option><option value="name">Name</option><option value="recent">Recently played</option></select></label>
    </div>
    <div className="section-heading results"><span aria-live="polite">{items.length} {items.length === 1 ? 'game' : 'games'}</span><div className="inline">
      {mode !== 'favorites' && <button className="icon" aria-label="Favorites only" aria-pressed={onlyFavorite} onClick={() => setOnlyFavorite(!onlyFavorite)}><Heart size={17}/></button>}
      <button className="icon" aria-label="Grid view" aria-pressed={!list} onClick={() => setList(false)}><Grid2X2 size={17}/></button><button className="icon" aria-label="List view" aria-pressed={list} onClick={() => setList(true)}><List size={18}/></button>
    </div></div>
    {items.length ? <GameGrid items={items} list={list}/> : <p className="empty">{mode === 'recent' && !recent.size ? 'Games you play will appear here.' : mode === 'favorites' && !data.favorites.length ? 'Save games with the heart button to see them here.' : 'No games match these filters.'}</p>}
  </section>;
}

function Filter({title,value,change,options}: {title:string; value:string; change:(value:string)=>void; options:string[]}) {
  return <label>{title}<select value={value} onChange={event => change(event.target.value)}><option>All</option>{options.map(option => <option key={option}>{option}</option>)}</select></label>;
}

let pendingScroll: {key:string;top:number} | undefined;

export function Detail() {
  useOfflineRefresh();
  const { id } = useParams();
  const game = games.find(item => item.id === id);
  const release = id ? getRelease(id) : {};
  useLayoutEffect(() => {
    if (!id || !pendingScroll || (history.state?.key ?? 'default') !== pendingScroll.key) return;
    const top = pendingScroll.top;
    pendingScroll = undefined;
    requestAnimationFrame(() => window.scrollTo(0,top));
  },[id]);
  if (!game) return <Missing/>;
  const related = games.filter(item => item.id !== id).sort((a,b) => Number(b.genre === game.genre) - Number(a.genre === game.genre)).slice(0,4);
  return <><Link className="back" to="/library"><ArrowLeft size={17}/> Game library</Link><Hero game={game} detail><div onClickCapture={event => { if ((event.target as Element).closest('a[href^="/play/"]')) pendingScroll = {key:history.state?.key ?? 'default',top:scrollY}; }}><DistributionActions game={game} favorite={<Favorite game={game} text/>}/></div></Hero>
    <section className="shelf"><h2>Game information</h2><div className="detail-info">
      <div><Monitor size={21}/><h3>{release.platforms ? 'Supported platforms' : 'Planned platforms'}</h3><p>{(release.platforms ?? ['web','windows','android']).map(platform => ({web:'Web',windows:'Windows',android:'Android'})[platform]).join(' · ')}</p><p>{game.id === 'snake' ? 'Easy, Medium and Hard' : game.difficulty + ' difficulty'}</p>{release.requirements && <p>{release.requirements}</p>}</div>
      <div><Keyboard size={21}/><h3>{release?.runtime ? 'Keyboard controls' : 'Planned keyboard controls'}</h3><p>{game.keyboard}</p></div>
      <div><Smartphone size={21}/><h3>{release?.runtime ? 'Touch controls' : 'Planned touch controls'}</h3><p>{game.touch}</p></div>
    </div></section>
    <section className="shelf"><h2>Gameplay preview</h2><figure className="game-preview">
      <img src={`/previews/${game.id}.webp`} alt={`${game.name} running in a browser`} loading="lazy" />
      <figcaption>Captured during browser gameplay</figcaption>
    </figure></section>
    <section className="shelf"><h2>Related games</h2><GameGrid items={related}/></section></>;
}

export function Missing() {
  return <section className="page"><h1>Page unavailable</h1><Link className="button" to="/">Back to home</Link></section>;
}
