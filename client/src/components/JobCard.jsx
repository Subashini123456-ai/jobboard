import { Link } from 'react-router-dom';

export const ago = (d) => {
  const days = Math.floor((Date.now() - new Date(d)) / 86400000);
  return days < 1 ? 'Today' : days === 1 ? 'Yesterday' : `${days} days ago`;
};

export default function JobCard({ job }) {
  return (
    <Link to={`/jobs/${job._id}`} className="job-card">
      <div>
        <h3>{job.title}</h3>
        <p className="company">{job.company}</p>
        <p className="meta">{job.location}{job.salary ? ` · ${job.salary}` : ''}</p>
      </div>
      <div className="card-side">
        <span className="tag">{job.type}</span>
        <span className="muted small">{ago(job.createdAt)}</span>
      </div>
    </Link>
  );
}
