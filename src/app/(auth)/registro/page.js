import { redirect } from 'next/navigation';
import { obtenerSesionActual } from '@/lib/auth';
import RegistroForm from './RegistroForm';

export default async function RegistroPage() {
  const session = await obtenerSesionActual();
  if (session) redirect(session.rol === 'superadmin' ? '/admin' : '/panel');

  return <RegistroForm />;
}
