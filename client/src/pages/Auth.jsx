import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext';

export default function Auth({ mode }) {
  const isRegister = mode === 'register';
  const { login, register } = useAuth();
  const nav = useNavigate();
  const [f, setF] = useState({ name: '', email: '', password: '', role: 'candidate', company: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError(''); setBusy(true);
    try {
      const user = isRegister ? await register(f) : await login(f.email, f.password);
      nav(user.role === 'employer' ? '/employer' : '/candidate');
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  };

  return (
    <div className="page narrow">
      <h1>{isRegister ? 'Create your account' : 'Log in'}</h1>
      <form onSubmit={submit} className="panel">
        {isRegister && (
          <fieldset className="roles">
            <legend>I am a</legend>
            <label><input type="radio" name="role" checked={f.role === 'candidate'} onChange={() => setF({ ...f, role: 'candidate' })} /> Job seeker</label>
            <label><input type="radio" name="role" checked={f.role === 'employer'} onChange={() => setF({ ...f, role: 'employer' })} /> Employer</label>
          </fieldset>
        )}
        {isRegister && <label>Full name<input value={f.name} onChange={set('name')} required autoComplete="name" /></label>}
        {isRegister && f.role === 'employer' && <label>Company name<input value={f.company} onChange={set('company')} required /></label>}
        <label>Email<input type="email" value={f.email} onChange={set('email')} required autoComplete="email" /></label>
        <label>Password<input type="password" value={f.password} onChange={set('password')} required minLength={isRegister ? 8 : undefined} autoComplete={isRegister ? 'new-password' : 'current-password'} />
          {isRegister && <span className="small muted">At least 8 characters.</span>}
        </label>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="btn" disabled={busy}>{busy ? 'Please wait…' : isRegister ? 'Create account' : 'Log in'}</button>
        <p className="small">
          {isRegister ? <>Already registered? <Link to="/login">Log in</Link></> : <>New here? <Link to="/register">Create an account</Link></>}
        </p>
      </form>
    </div>
  );
}
