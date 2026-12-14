import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../AuthContext';
import SearchBar from '../components/SearchBar';
import JobCard from '../components/JobCard';

export default function Home() {
  const { user } = useAuth();
  const [jobs, setJobs] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api('/jobs/featured').then((d) => setJobs(d.jobs)).catch((e) => setError(e.message));
  }, []);

  return (
    <>
      <section className="hero">
        <div className="hero-inner">
          <h1>Your next job is one search away.</h1>
          <p>Browse openings from employers hiring now, upload your resume once, and apply in a minute.</p>
          <SearchBar />
          {!user && (
            <p className="hero-links">
              Hiring? <Link to="/register">Create an employer account</Link> and post your first job.
            </p>
          )}
        </div>
      </section>

      <section className="page">
        <div className="row-between">
          <h2>Featured jobs</h2>
          <Link to="/jobs">See all jobs</Link>
        </div>
        {error && <p className="error">{error}</p>}
        {!jobs && !error && <p className="muted">Loading jobs…</p>}
        {jobs && jobs.length === 0 && <p className="muted">No featured jobs yet. <Link to="/jobs">Browse all jobs</Link>.</p>}
        <div className="list">{jobs?.map((j) => <JobCard key={j._id} job={j} />)}</div>
      </section>
    </>
  );
}
