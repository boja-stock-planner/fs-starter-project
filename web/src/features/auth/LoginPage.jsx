import { useEffect, useState } from 'react';
import './login.css';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { toApiError } from '../../shared/api/apiError.js';
import { useLogin } from './authApi.js';
import { usePageTitle } from '../../shared/usePageTitle.js';

const MILLISECONDS_PER_SECOND = 1000;

export function LoginPage() {
  usePageTitle('Masuk');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [problem, setProblem] = useState(null);
  const login = useLogin();
  const navigate = useNavigate();
  const [search] = useSearchParams();
  useEffect(() => {
    if (problem?.code !== 'LOGIN_LOCKED' || problem.retryAfterSeconds === undefined) return;
    const timer = setTimeout(() => setProblem(null), problem.retryAfterSeconds * MILLISECONDS_PER_SECOND);
    return () => clearTimeout(timer);
  }, [problem]);

  async function submitLogin(event) {
    event.preventDefault();
    setProblem(null);
    try {
      await login.mutateAsync({ username, password });
      const next = search.get('lanjut');
      navigate(
        next?.startsWith('/') && !next.startsWith('//') && !next.includes('\\') ? next : '/',
        { replace: true },
      );
    } catch (error) {
      setProblem(toApiError(error));
    }
  }
  return (
    <main className="login-page">
      <LoginForm username={username} password={password} setUsername={setUsername} setPassword={setPassword} problem={problem} login={login} submitLogin={submitLogin} />
    </main>
  );
}

function LoginForm({ username, password, setUsername, setPassword, problem, login, submitLogin }) {
  return (
      <form className="card login-form" onSubmit={submitLogin}>
        <img className="login-logo" src="/boja.png" alt="Boja Bhumi" />
        <div><h1>Masuk</h1><p className="muted small">Stock Planner Boja Factory</p></div>
        <label>
          Nama pengguna
          <input
            className="input"
            autoComplete="username"
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            required
          />
        </label>
        <label>
          Kata sandi
          <input
            className="input"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />
        </label>
        {problem && (
          <p role="alert" className="form-error">
            {problem.message}
          </p>
        )}
        <button
          className="button-primary"
          type="submit"
          disabled={login.isPending || problem?.code === 'LOGIN_LOCKED'}
        >
          {login.isPending ? 'Memproses…' : 'Masuk'}
        </button>
      </form>
  );
}
