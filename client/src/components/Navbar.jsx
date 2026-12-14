import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const nav = useNavigate();
  const close = () => setOpen(false);

  return (
    <header className="nav">
      <Link to="/" className="brand" onClick={close}>Job Board</Link>
      <button className="menu-btn" aria-label="Toggle menu" aria-expanded={open} onClick={() => setOpen(!open)}>
        {open ? 'Close' : 'Menu'}
      </button>
      <nav className={open ? 'links open' : 'links'}>
        <NavLink to="/jobs" onClick={close}>Find jobs</NavLink>
        {user ? (
          <>
            <NavLink to="/dashboard" onClick={close}>Dashboard</NavLink>
            <button className="btn ghost" onClick={() => { logout(); close(); nav('/'); }}>Log out</button>
          </>
        ) : (
          <>
            <NavLink to="/login" onClick={close}>Log in</NavLink>
            <Link to="/register" className="btn" onClick={close}>Sign up</Link>
          </>
        )}
      </nav>
    </header>
  );
}
