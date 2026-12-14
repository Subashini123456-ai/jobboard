import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../AuthContext';
import { ago } from '../components/JobCard';

export default function JobDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const [job, setJob] = useState(null);
  const [error, setError] = useState('');
  const [cover, setCover] = useState('');
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState({ type: '', text: '' });

  useEffect(() => {
    api(`/jobs/${id}`).then((d) => setJob(d.job)).catch((e) => setError(e.message));
  }, [id]);

  const apply = async (e) => {
    e.preventDefault();
    setMsg({ type: '', text: '' });
    if (!file) return setMsg({ type: 'error', text: 'Please attach your resume (PDF, DOC or DOCX, up to 2 MB).' });
    if (file.size > 2 * 1024 * 1024) return setMsg({ type: 'error', text: 'Resume is larger than 2 MB.' });
    const form = new FormData();
    form.append('resume', file);
    form.append('coverLetter', cover);
    setBusy(true);
    try {
      await api(`/jobs/${id}/apply`, { method: 'POST', form });
      setMsg({ type: 'ok', text: 'Application submitted. We sent a confirmation to your email.' });
      setFile(null); setCover('');
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
    } finally { setBusy(false); }
  };

  if (error) return <div className="page"><p className="error">{error}</p><Link to="/jobs">Back to jobs</Link></div>;
  if (!job) return <div className="page muted">Loading job…</div>;

  return (
    <div className="page detail">
      <article>
        <Link to="/jobs" className="small">← All jobs</Link>
        <h1>{job.title}</h1>
        <p className="company">{job.company}</p>
        <p className="meta">{job.location} · {job.type}{job.salary ? ` · ${job.salary}` : ''} · Posted {ago(job.createdAt).toLowerCase()}</p>
        <h2>About the role</h2>
        <p className="prewrap">{job.description}</p>
        {job.requirements?.length > 0 && (
          <>
            <h2>Requirements</h2>
            <ul>{job.requirements.map((r) => <li key={r}>{r}</li>)}</ul>
          </>
        )}
      </article>

      <aside className="panel">
        <h2>Apply for this job</h2>
        {!user && <p>Log in as a candidate to apply.</p>}
        {!user && <div className="row"><Link className="btn" to="/login">Log in</Link><Link className="btn ghost" to="/register">Sign up</Link></div>}
        {user?.role === 'employer' && <p className="muted">Employer accounts cannot apply for jobs.</p>}
        {user?.role === 'candidate' && (
          <form onSubmit={apply}>
            <label>Cover letter (optional)
              <textarea rows="5" maxLength="2000" value={cover} onChange={(e) => setCover(e.target.value)} placeholder="Tell the employer why you are a good fit." />
            </label>
            <label>Resume
              <input type="file" accept=".pdf,.doc,.docx" onChange={(e) => setFile(e.target.files[0] || null)} />
            </label>
            {msg.text && <p className={msg.type === 'ok' ? 'success' : 'error'} role="status">{msg.text}</p>}
            <button className="btn" disabled={busy}>{busy ? 'Submitting…' : 'Submit application'}</button>
          </form>
        )}
      </aside>
    </div>
  );
}
