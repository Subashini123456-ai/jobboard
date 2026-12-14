import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, openResume } from '../api';
import { useAuth } from '../AuthContext';

const blank = { title: '', location: '', type: 'Full-time', salary: '', description: '', requirements: '' };

export default function EmployerDashboard() {
  const { user, setUser } = useAuth();
  const [jobs, setJobs] = useState(null);
  const [form, setForm] = useState(blank);
  const [editing, setEditing] = useState(null);
  const [msg, setMsg] = useState({ type: '', text: '' });
  const [openJob, setOpenJob] = useState(null);
  const [apps, setApps] = useState([]);
  const [company, setCompany] = useState(user.company || '');
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const load = () => api('/jobs/mine').then((d) => setJobs(d.jobs)).catch((e) => setMsg({ type: 'error', text: e.message }));
  useEffect(() => { load(); }, []);

  const submit = async (e) => {
    e.preventDefault();
    const body = { ...form, requirements: form.requirements.split('\n') };
    try {
      await api(editing ? `/jobs/${editing}` : '/jobs', { method: editing ? 'PUT' : 'POST', body });
      setMsg({ type: 'ok', text: editing ? 'Job updated.' : 'Job posted.' });
      setForm(blank); setEditing(null); load();
    } catch (err) { setMsg({ type: 'error', text: err.message }); }
  };

  const edit = (j) => {
    setEditing(j._id);
    setForm({ title: j.title, location: j.location, type: j.type, salary: j.salary || '', description: j.description, requirements: (j.requirements || []).join('\n') });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const remove = async (j) => {
    if (!window.confirm(`Delete "${j.title}" and all its applications?`)) return;
    try { await api(`/jobs/${j._id}`, { method: 'DELETE' }); if (openJob === j._id) setOpenJob(null); load(); }
    catch (err) { setMsg({ type: 'error', text: err.message }); }
  };

  const viewApplicants = async (j) => {
    if (openJob === j._id) return setOpenJob(null);
    try { const d = await api(`/jobs/${j._id}/applications`); setApps(d.applications); setOpenJob(j._id); }
    catch (err) { setMsg({ type: 'error', text: err.message }); }
  };

  const setStatus = async (id, status) => {
    try {
      const d = await api(`/applications/${id}/status`, { method: 'PATCH', body: { status } });
      setApps(apps.map((a) => (a._id === id ? { ...a, status: d.application.status } : a)));
    } catch (err) { setMsg({ type: 'error', text: err.message }); }
  };

  const saveCompany = async () => {
    try { const d = await api('/auth/me', { method: 'PUT', body: { company } }); setUser(d.user); setMsg({ type: 'ok', text: 'Company name saved. New jobs will use it.' }); }
    catch (err) { setMsg({ type: 'error', text: err.message }); }
  };

  return (
    <div className="page two-col">
      <section>
        <h1>My job postings</h1>
        {msg.text && <p className={msg.type === 'ok' ? 'success' : 'error'} role="status">{msg.text}</p>}
        {!jobs && <p className="muted">Loading…</p>}
        {jobs?.length === 0 && <p>You have not posted any jobs yet. Use the form to post your first one.</p>}
        <div className="list">
          {jobs?.map((j) => (
            <div key={j._id} className="job-block">
              <div className="job-card static">
                <div>
                  <h3><Link to={`/jobs/${j._id}`}>{j.title}</Link></h3>
                  <p className="meta">{j.location} · {j.type}</p>
                  <p className="small">{j.applicants} {j.applicants === 1 ? 'applicant' : 'applicants'}</p>
                </div>
                <div className="actions">
                  <button className="btn ghost" onClick={() => viewApplicants(j)}>{openJob === j._id ? 'Hide applicants' : 'View applicants'}</button>
                  <button className="btn ghost" onClick={() => edit(j)}>Edit</button>
                  <button className="btn danger" onClick={() => remove(j)}>Delete</button>
                </div>
              </div>
              {openJob === j._id && (
                <div className="applicants">
                  {apps.length === 0 && <p className="muted">No applications yet.</p>}
                  {apps.map((a) => (
                    <div key={a._id} className="applicant">
                      <div>
                        <strong>{a.candidate?.name}</strong> <span className="muted small">{a.candidate?.email}</span>
                        {a.candidate?.headline && <p className="small">{a.candidate.headline}</p>}
                        {a.candidate?.skills?.length > 0 && <p className="small">Skills: {a.candidate.skills.join(', ')}</p>}
                        {a.coverLetter && <p className="small prewrap">{a.coverLetter}</p>}
                        <button className="link-btn" onClick={() => openResume(a._id, a.resumeName).catch((e) => alert(e.message))}>Download resume</button>
                      </div>
                      <label className="small">Status
                        <select value={a.status} onChange={(e) => setStatus(a._id, e.target.value)}>
                          <option disabled value="Applied">Applied</option>
                          {['Reviewed', 'Shortlisted', 'Rejected'].map((s) => <option key={s}>{s}</option>)}
                        </select>
                      </label>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      <section>
        <h2>{editing ? 'Edit job' : 'Post a job'}</h2>
        <form className="panel" onSubmit={submit}>
          <label>Job title<input value={form.title} onChange={set('title')} required maxLength="120" /></label>
          <label>Location<input value={form.location} onChange={set('location')} required placeholder="City or Remote" /></label>
          <label>Job type
            <select value={form.type} onChange={set('type')}>
              {['Full-time', 'Part-time', 'Internship', 'Contract', 'Remote'].map((t) => <option key={t}>{t}</option>)}
            </select>
          </label>
          <label>Salary (optional)<input value={form.salary} onChange={set('salary')} placeholder="e.g. ₹4–6 LPA" /></label>
          <label>Description<textarea rows="6" value={form.description} onChange={set('description')} required maxLength="5000" /></label>
          <label>Requirements (one per line)<textarea rows="4" value={form.requirements} onChange={set('requirements')} /></label>
          <button className="btn">{editing ? 'Save changes' : 'Post job'}</button>
          {editing && <button type="button" className="btn ghost" onClick={() => { setEditing(null); setForm(blank); }}>Cancel edit</button>}
        </form>

        <h2>Company account</h2>
        <div className="panel">
          <p className="small muted">Signed in as {user.email}</p>
          <label>Company name<input value={company} onChange={(e) => setCompany(e.target.value)} /></label>
          <button className="btn ghost" onClick={saveCompany}>Save company name</button>
        </div>
      </section>
    </div>
  );
}
