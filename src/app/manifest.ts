import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'InvoCo — Client Operations & Invoicing',
    short_name: 'InvoCo',
    description:
      'Manage clients, projects, change requests, and multi-currency invoicing.',
    start_url: '/dashboard',
    display: 'standalone',
    background_color: '#F4F5F7',
    theme_color: '#FFFFFF',
    icons: [
      {
        src: '/icon.jpg',
        sizes: '512x512',
        type: 'image/jpeg',
        purpose: 'any',
      },
    ],
  };
}

