import { getAppUrl } from '@/lib/env';

export const dynamic = 'force-dynamic';

export default function sitemap() {
  const baseUrl = getAppUrl();
  return ['/', '/terminos', '/privacidad', '/tienda/el-buen-sabor'].map((path) => ({
    url: `${baseUrl}${path}`,
  }));
}
