import { Component, Suspense, lazy, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter, createRoutesFromElements, Route, RouterProvider, Link } from 'react-router-dom';
import { Layout } from './layout';
import { initializePlayer } from './storage';
import './style.css';

const Home = lazy(() => import('./routes/catalog').then(module => ({default:module.Home})));
const Catalog = lazy(() => import('./routes/catalog').then(module => ({default:module.Catalog})));
const Detail = lazy(() => import('./routes/catalog').then(module => ({default:module.Detail})));
const Missing = lazy(() => import('./routes/catalog').then(module => ({default:module.Missing})));
const Profile = lazy(() => import('./routes/player').then(module => ({default:module.Profile})));
const Achievements = lazy(() => import('./routes/player').then(module => ({default:module.Achievements})));
const Leaderboard = lazy(() => import('./routes/player').then(module => ({default:module.Leaderboard})));
const About = lazy(() => import('./routes/player').then(module => ({default:module.About})));
const Play = lazy(() => import('./routes/play'));
const Downloads = lazy(() => import('./routes/downloads'));
const Settings = lazy(() => import('./routes/settings').then(module => ({default:module.Settings})));

class ErrorBoundary extends Component<{children: ReactNode},{failed:boolean}> {
  state = {failed:false};
  static getDerivedStateFromError() { return {failed:true}; }
  componentDidCatch(error: Error) { console.error('ARCVEX render error',error); }
  render() {
    return this.state.failed ? <main className="page recovery"><h1>ARCVEX could not load</h1><button onClick={() => location.reload()}>Reload</button></main> : this.props.children;
  }
}

function PlayError() {
  return <main className="page recovery"><h1>ARCVEX could not open this page</h1><Link className="button" to="/library">Game library</Link></main>;
}
const router = createBrowserRouter(createRoutesFromElements(<>
  <Route path="play/:id" element={<Play/>} errorElement={<PlayError/>}/>
  <Route path="games/:id/play" element={<Play/>} errorElement={<PlayError/>}/>
  <Route element={<Layout/>} errorElement={<PlayError/>}>
    <Route index element={<Home/>}/>
    <Route path="explore" element={<Catalog key="explore" mode="explore"/>}/>
    <Route path="library" element={<Catalog key="library"/>}/>
    <Route path="favorites" element={<Catalog key="favorites" mode="favorites"/>}/>
    <Route path="recent" element={<Catalog key="recent" mode="recent"/>}/>
    <Route path="games/:id" element={<Detail/>}/>
    <Route path="profile" element={<Profile/>}/>
    <Route path="leaderboard" element={<Leaderboard/>}/>
    <Route path="achievements" element={<Achievements/>}/>
    <Route path="downloads" element={<Downloads/>}/>
    <Route path="settings" element={<Settings/>}/>
    <Route path="about" element={<About/>}/>
    <Route path="*" element={<Missing/>}/>
  </Route>
</>));
void initializePlayer();
createRoot(document.getElementById('root')!).render(<ErrorBoundary><Suspense fallback={<div role="status" className="skeleton">Loading ARCVEX...</div>}><RouterProvider router={router}/></Suspense></ErrorBoundary>);
