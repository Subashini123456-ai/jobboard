import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, openResume } from '../api';
import { useAuth } from '../AuthContext';
import { ago } from '../components/JobCard';

export default function CandidateDashboard() {
  const { user, setUser } = useAuth();
  const [apps, setApps] = useState(null);
  const [p, setP] = useState({
    name: user.name || '', headline: user.headline || '', phone: user.phone || '',
    location: user.location || '', bio: user.bio || '', skills: (user.skills || []).join(', '),
  });
  const [msg, setMsg] = useState({ type: '', text: '' });
  const set = (k) => (e) => setP({ ...p, [k]: e.target.value });

  useEffect(() => { api('/applications/mine').then((d) => setApps(d.applications)).catch(() => setApps([])); }, []);

  const save = async (e) => {
    e.preventDefault();
    try {
      const d = await api('/auth/me', { method: 'PUT', body: { ...p, skills: p.skills.split(',') } });
      setUser(d.user);
      setMsg({ type: 'ok', text: 'Profile saved.' });
    } catch (err) { setMsg({ type: 'error', text: err.message }); }
  };

  return (
    <div className="page two-col">
      <section>
        <h1>My applications</h1>
        {!apps && <p className="muted">Loading…</p>}
        {apps?.length === 0 && <p>You have not applied for any jobs yet. <Link to="/jobs">Find a job</Link>.</p>}
        <div className="list">
          {apps?.map((a) => (
            <div className="job-card static" key={a._id}>
              <div>
                <h3>{a.job ? <Link to={`/jobs/${a.job._id}`}>{a.job.title}</Link> : 'Job removed'}</h3>
                <p className="company">{a.job?.company}</p>
                <p className="meta">Applied {ago(a.createdAt).toLowerCase()}</p>
                <button className="link-btn" onClick={() => openResume(a._id, a.resumeName).catch((e) => alert(e.message))}>My resume: {a.resumeName}</button>
              </div>
              <span className={`status ${a.status.toLowerCase()}`}>{a.status}</span>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h2>My profile</h2>
        <form className="panel" onSubmit={save}>
          <label>Full name<input value={p.name} onChange={set('name')} required /></label>
          <label>Headline<input value={p.headline} onChange={set('headline')} placeholder="e.g. 3rd year CSE student" maxLength="120" /></label>
          <label>Phone<input value={p.phone} onChange={set('phone')} /></label>
          <label>Location<input value={p.location} onChange={set('location')} /></label>
          <label>Skills (comma separated)<input value={p.skills} onChange={set('skills')} placeholder="React, Node.js, MongoDB" /></label>
          <label>About you<textarea rows="4" maxLength="1000" value={p.bio} onChange={set('bio')} /></label>
          {msg.text && <p className={msg.type === 'ok' ? 'success' : 'error'} role="status">{msg.text}</p>}
          <button className="btn">Save profile</button>
        </form>
      </section>
    </div>
  );
}
