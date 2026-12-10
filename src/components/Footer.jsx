import { openConsent } from './ConsentBanner.jsx';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="footer__inner">
        <p className="footer__mark">DNW</p>
        <p className="footer__note">
          Independent interview concept project. Not an official website. Not affiliated with, endorsed by or produced
          by Dhanda Nyoliwala, any label, venue or ticketing platform. Reference photograph credited on the hero.
        </p>
        <a className="footer__top" href="#top">Back to top</a>
        <p className="footer__note footer__privacy" id="privacy">
          Privacy: votes, fan cards and DNW Crew demo sign-ups stay in your browser and are never sent anywhere. City
          requests are stored anonymously on our server (city and source only; no name, email or IP address). Anonymous interaction events (random IDs, no names or emails) are logged on this device, and sent to
          Google Analytics only if you allow it.{' '}
          <button type="button" className="footer__link" onClick={openConsent}>Analytics settings</button>
        </p>
      </div>
    </footer>
  );
}
