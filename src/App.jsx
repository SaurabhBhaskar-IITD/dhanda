import Nav from './components/Nav.jsx';
import Hero from './components/Hero.jsx';
import Music from './components/Music.jsx';
import Shows from './components/Shows.jsx';
import CityRequest from './components/CityRequest.jsx';
import FanZone from './components/FanZone.jsx';
import Crew from './components/Crew.jsx';
import Story from './components/Story.jsx';
import Footer from './components/Footer.jsx';
import { lazy, Suspense } from 'react';
// Analytics page code is only downloaded on /analytics, not by every fan.
const Dashboard = lazy(() => import('./components/Dashboard.jsx'));
import ConsentBanner from './components/ConsentBanner.jsx';

export default function App() {
  const isDashboard = window.location.pathname.replace(/\/+$/, '') === '/analytics';
  if (isDashboard) return <Suspense fallback={null}><Dashboard /></Suspense>;

  return (
    <>
      <a className="skip-link" href="#music">Skip to music</a>
      <Nav />
      <main>
        <Hero />
        <div className="tape" aria-hidden="true">
          <div className="tape__track">
            {Array.from({ length: 2 }).map((_, i) => (
              <span key={i}>Rooted in Haryana · Heard worldwide · Full Set · Live Dates · DNW Crew · </span>
            ))}
          </div>
        </div>
        <Music />
        <Shows />
        <CityRequest />
        <FanZone />
        <Crew />
        <Story />
      </main>
      <Footer />
      <ConsentBanner />
    </>
  );
}
