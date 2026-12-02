export default function AuthLayout({ children, quote, cite }) {
  return (
    <div className="auth">
      <aside className="auth__art" aria-hidden="true">
        <p className="eyebrow eyebrow--light">Reel Diary · Admit one</p>
        <blockquote>
          <p>{quote}</p>
          <cite>{cite}</cite>
        </blockquote>
        <ul className="auth__list">
          <li>Log films, series &amp; anime</li>
          <li>Track every season and episode</li>
          <li>Rate, review &amp; read others</li>
        </ul>
        <div className="auth__sun" />
      </aside>
      <div className="auth__form">{children}</div>
    </div>
  );
}
