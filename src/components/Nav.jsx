const LINKS = [
  ['#music', 'Music'],
  ['#shows', 'Live'],
  ['#city', 'Bring DNW'],
  ['#fan-zone', 'Fan Zone'],
  ['#crew', 'DNW Crew'],
  ['#story', 'Story'],
];

export default function Nav() {
  return (
    <header className="nav">
      <div className="nav__inner">
        <a className="nav__mark" href="#top" aria-label="Dhanda Nyoliwala home">DNW</a>
        <nav aria-label="Primary">
          <ul className="nav__links">
            {LINKS.map(([href, label]) => (
              <li key={href}><a href={href}>{label}</a></li>
            ))}
          </ul>
        </nav>
      </div>
    </header>
  );
}
