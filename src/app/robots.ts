import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/'],
        disallow: [
          '/dashboard',
          '/clients',
          '/projects',
          '/invoices',
          '/payments',
          '/documents',
          '/settings',
          '/change-requests',
          '/change-order',
          '/portal',
          '/invite',
          '/intake',
          '/api',
        ],
      },
    ],
  };
}

