import { getAppUrl } from '@/lib/env';

export const dynamic = 'force-dynamic';

export default function robots() {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/panel', '/admin', '/api'],
    },
    sitemap: `${getAppUrl()}/sitemap.xml`,
  };
}
