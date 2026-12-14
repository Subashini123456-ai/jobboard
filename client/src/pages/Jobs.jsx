import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../api';
import SearchBar from '../components/SearchBar';
import JobCard from '../components/JobCard';

const TYPES = ['Full-time', 'Part-time', 'Internship', 'Contract', 'Remote'];

export default function Jobs() {
  const [params, setParams] = useSearchParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const q = params.get('q') || '', location = params.get('location') || '';
  const type = params.get('type') || '', page = params.get('page') || '1';

  useEffect(() => {
    setData(null); setError('');
    api(`/jobs?${new URLSearchParams({ q, location, type, page })}`).then(setData).catch((e) => setError(e.message));
  }, [q, location, type, page]);

  const update = (changes) => {
    const p = new URLSearchParams(params);
    Object.entries({ page: '1', ...changes }).forEach(([k, v]) => (v ? p.set(k, v) : p.delete(k)));
    setParams(p);
  };

  return (
    <div className="page">
      <h1>Find jobs</h1>
      <SearchBar key={q + location} initialQ={q} initialLocation={location} onSearch={update} />
      <div className="filters">
        <button className={!type ? 'chip active' : 'chip'} onClick={() => update({ type: '' })}>All types</button>
        {TYPES.map((t) => (
          <button key={t} className={type === t ? 'chip active' : 'chip'} onClick={() => update({ type: t })}>{t}</button>
        ))}
      </div>

      {error && <p className="error">{error}</p>}
      {!data && !error && <p className="muted">Loading jobs…</p>}
      {data && (
        <>
          <p className="muted">{data.total} {data.total === 1 ? 'job' : 'jobs'} found</p>
          {data.jobs.length === 0 && <p>No jobs match your search. Try a shorter keyword or clear the filters.</p>}
          <div className="list">{data.jobs.map((j) => <JobCard key={j._id} job={j} />)}</div>
          {data.pages > 1 && (
            <div className="pager">
              <button className="btn ghost" disabled={data.page <= 1} onClick={() => update({ page: String(data.page - 1) })}>Previous</button>
              <span>Page {data.page} of {data.pages}</span>
              <button className="btn ghost" disabled={data.page >= data.pages} onClick={() => update({ page: String(data.page + 1) })}>Next</button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
