import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'PolyMe',
    short_name: 'PolyMe',
    description: 'Build your blocky self. Break reality.',
    start_url: '/',
    display: 'standalone',
    background_color: '#fff8ef',
    theme_color: '#ff6b5b',
    icons: [
      {
        src: '/icons/polyme-192.png',
        sizes: '192x192',
        type: 'image/png',
      },
      {
        src: '/icons/polyme-512.png',
        sizes: '512x512',
        type: 'image/png',
      },
    ],
  };
}
