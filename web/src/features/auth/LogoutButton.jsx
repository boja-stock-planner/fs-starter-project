import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { toApiError } from '../../shared/api/apiError.js';
import { useLogout } from './authApi.js';

export function LogoutButton() {
  const logout = useLogout();
  const navigate = useNavigate();
  async function logoutAdmin() {
    try {
      await logout.mutateAsync();
      navigate('/masuk', { replace: true });
    } catch (error) {
      toast.error(toApiError(error).message);
    }
  }
  return (
    <button
      className="logout-button"
      type="button"
      disabled={logout.isPending}
      onClick={logoutAdmin}
    >
      Keluar
    </button>
  );
}
