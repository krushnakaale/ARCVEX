import { useState } from 'react';
import { Link } from 'react-router-dom';
import { UserRound, Trophy, Medal, Clock3, Heart, Globe, GitFork, BriefcaseBusiness, Camera } from 'lucide-react';
import { developerPortfolio } from '../developer';
import { games } from '../games';
import { usePlayer } from '../storage';
import { GameGrid } from './catalog';

const gameName = (id: string) => games.find(game => game.id === id)?.name ?? id;
const avatars = ['violet','blue','green','amber'] as const;
export function Profile() {
  const data = usePlayer(state => state.data);
  const update = usePlayer(state => state.update);
  const ready = usePlayer(state => state.ready);
  const [name,setName] = useState<string | null>(null);
  const [message,setMessage] = useState('');
  const seconds = data.sessions.reduce((sum, session) => sum + session.seconds, 0);
  const saved = games.filter(game => data.favorites.includes(game.id));
  return <section className="page"><h1>Player profile</h1>
    <div className="profile-identity"><div className="avatar" data-avatar={data.avatar}><UserRound size={34}/></div><div><h2>{data.name}</h2><p>Local player</p></div></div>
    <form className="inline profile-form" onSubmit={async event => {
      event.preventDefault();
      const next = (name ?? data.name).trim();
      if (!next) { setMessage('Enter a username.'); return; }
      if (await update(player => ({...player, name:next}))) { setName(null); setMessage('Username saved.'); }
    }}><label>Username<input required maxLength={30} value={name ?? data.name} onChange={event => {setName(event.target.value);setMessage('');}} /></label><button disabled={!ready || name === null} type="submit">Save username</button></form>
    <p role="status">{message}</p>
    <fieldset className="avatars"><legend>Avatar color</legend>{avatars.map(avatar => <button key={avatar} className="icon avatar" data-avatar={avatar} aria-pressed={data.avatar === avatar} aria-label={`${avatar} avatar`} disabled={!ready} onClick={() => void update(player => ({...player,avatar}))}><UserRound size={19}/></button>)}</fieldset>
    <div className="detail-info shelf"><div><Clock3 size={20}/><h3>Total playtime</h3><p>{Math.floor(seconds / 60)} min</p></div><div><Heart size={20}/><h3>Favorites</h3><p>{saved.length}</p></div><div><Medal size={20}/><h3>Achievements</h3><p>{data.achievements.filter(item => item.progress === 1).length} unlocked</p></div></div>
    <section className="shelf"><div className="section-heading"><h2>Favorites</h2><Link to="/favorites">All favorites</Link></div>{saved.length ? <GameGrid items={saved.slice(0,4)}/> : <p className="empty">Favorite games will appear here.</p>}</section>
    <section className="shelf"><div className="section-heading"><h2>Activity history</h2><Link to="/recent">Recently played</Link></div>
      {data.sessions.length ? <ul className="data-list">{[...data.sessions].sort((a,b)=>b.time-a.time).slice(0,10).map((session,index)=><li key={index}>{gameName(session.game)} <span>{new Date(session.time).toLocaleDateString()}</span></li>)}</ul> : <p className="empty">Your play sessions will appear here.</p>}
      <Link to="/leaderboard">Personal high scores</Link>
    </section>
  </section>;
}

export function Leaderboard() {
  const sessions = usePlayer(state => state.data.sessions);
  const [selected, setSelected] = useState('');
  const scores = new Map<string,number>();
  for (const {game,score} of sessions) if (score !== undefined) scores.set(game, Math.max(scores.get(game) ?? -Infinity,score));
  const game = selected || scores.keys().next().value;
  const runs = sessions.filter(session => session.game === game && session.score !== undefined)
    .sort((a,b) => (b.score ?? 0) - (a.score ?? 0) || b.time - a.time).slice(0,10);
  return <section className="page"><h1>Leaderboard</h1><h2>Personal bests</h2>
    {scores.size ? <ul className="data-list">{[...scores].map(([id,score]) => <li key={id}>{gameName(id)}<strong>{score.toLocaleString()}</strong></li>)}</ul> : <div className="empty"><Trophy size={25}/><p>Record a score in a game to see your personal best here.</p></div>}
    {game && <section className="shelf"><h2>Local score history</h2><label>Game<select value={game} onChange={event => setSelected(event.target.value)}>{[...scores.keys()].map(id => <option key={id} value={id}>{gameName(id)}</option>)}</select></label>
      <ol className="data-list">{runs.map((run,index) => <li key={index}><span>{index + 1}. {new Date(run.time).toLocaleDateString()}</span><strong>{run.score?.toLocaleString()}</strong></li>)}</ol>
    </section>}
  </section>;
}

export function Achievements() {
  const achievements = usePlayer(state => state.data.achievements);
  return <section className="page"><h1>Achievements</h1>
    {achievements.length ? <ul className="data-list">{achievements.map(item => <li key={`${item.game}:${item.id}`}><div>{item.id}<p>{gameName(item.game)}</p></div><span>{item.progress === 1 ? 'Unlocked' : `${Math.round(item.progress*100)}%`}</span></li>)}</ul> : <div className="empty"><Medal size={25}/><p>Achievements and progress will appear here as you play.</p></div>}
  </section>;
}

export function About() {
  return <section className="page prose about-page">
    <h1>About ARCVEX</h1>
    <div className="about-overview">
      <p><strong>Enter. Play. Repeat.</strong></p>
      <p>ARCVEX is a local-first home for a collection of arcade, strategy, racing and 3D games.</p>
      <h2>Game library</h2>
      <p>Explore eight playable games, save favorites, and personalize your local profile.</p>
      <h2>Offline access</h2>
      <p>The installed web app can open the catalog and your profile offline once its assets are cached. Local data stays in this browser unless you export it.</p>
      <Link to="/library" className="button">Browse the library</Link>
    </div>

    <section className="developer-profile" aria-labelledby="about-developer">
      <header className="developer-identity">
        <h2 id="about-developer">Meet the Creator</h2>
        <p className="developer-name">Krushna Kale</p>
        <p className="developer-title">Computer Science &amp; Engineering Student<br/>Creator of ARCVEX &middot; India</p>
        <span className="developer-workspace" aria-hidden="true"/>
      </header>

      <div className="developer-story">
        <p className="developer-intro">I'm a Computer Science and Engineering student who enjoys exploring technology and turning ideas into working projects.</p>
        <h3>Behind ARCVEX</h3>
        <p>ARCVEX started with a simple idea: bringing different gaming experiences together on a single platform without making gaming unnecessarily complicated.</p>
        <p>This project reflects my interest in game development, modern web technologies, and building applications that people can actually use. I'm continuously learning, experimenting, fixing problems, and improving ARCVEX with every update.</p>
        <p>ARCVEX is an independent personal project, built with curiosity, creativity, and a passion for technology.</p>
        <p className="developer-signature" aria-hidden="true">Krushna Kale</p>

        <h3>Connect with Me</h3>
        <ul className="developer-links">
          <li><a href={developerPortfolio}><Globe size={17} aria-hidden="true"/>Portfolio</a></li>
          <li><a href="https://github.com/krushnakaale"><GitFork size={17} aria-hidden="true"/>GitHub</a></li>
          <li><a href="https://www.linkedin.com/in/krushnakaale/"><BriefcaseBusiness size={17} aria-hidden="true"/>LinkedIn</a></li>
          <li><a href="https://www.instagram.com/krushnakaale/"><Camera size={17} aria-hidden="true"/>Instagram</a></li>
        </ul>
      </div>
    </section>
  </section>;
}
