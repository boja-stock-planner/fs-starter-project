import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { toApiError } from '../../shared/api/apiError.js';
import { useLogin } from './authApi.js';

export function LoginPage() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [problem, setProblem] = useState(null);
  const login = useLogin();
  const navigate = useNavigate();
  const [search] = useSearchParams();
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
      <form className="card login-form" onSubmit={submitLogin}>
        <h1>Masuk</h1>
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
    </main>
  );
}
