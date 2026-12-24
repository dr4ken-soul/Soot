import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Soot',
    short_name: 'Soot',
    description: 'Satellite estimates of flaring at sites worldwide, from 2012 to 2025.',
    start_url: '/',
    display: 'standalone',
    background_color: '#0E1110',
    theme_color: '#0E1110',
    icons: [
      { src: '/icons/soot-icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icons/soot-icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
    ],
  };
}
