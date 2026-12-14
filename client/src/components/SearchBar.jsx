import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

export default function SearchBar({ initialQ = '', initialLocation = '', onSearch }) {
  const [q, setQ] = useState(initialQ);
  const [location, setLocation] = useState(initialLocation);
  const nav = useNavigate();

  const submit = (e) => {
    e.preventDefault();
    if (onSearch) return onSearch({ q: q.trim(), location: location.trim() });
    const p = new URLSearchParams();
    if (q.trim()) p.set('q', q.trim());
    if (location.trim()) p.set('location', location.trim());
    nav(`/jobs?${p}`);
  };

  return (
    <form className="search" onSubmit={submit} role="search">
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Job title, skill or company" aria-label="Job title, skill or company" />
      <input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="City or Remote" aria-label="Location" />
      <button className="btn" type="submit">Search jobs</button>
    </form>
  );
}
