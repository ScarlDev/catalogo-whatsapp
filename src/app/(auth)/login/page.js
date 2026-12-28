import { redirect } from 'next/navigation';
import { obtenerSesionActual } from '@/lib/auth';
import LoginScreen from './LoginForm';

export default async function LoginPage() {
  const session = await obtenerSesionActual();
  if (session) redirect(session.rol === 'superadmin' ? '/admin' : '/panel');

  return <LoginScreen />;
}
