import type { Metadata } from 'next';
import './globals.css';
import { Providers } from '../src/components/Providers';

export const metadata: Metadata = {
  title: 'LOKA - Ada Apa di Jakarta? | Discovery Wisata & Kuliner',
  description:
    'Platform modern penemuan tempat seru, hidden gem, kuliner viral, wisata, dan itinerary Jakarta.',
  openGraph: {
    title: 'LOKA - Ada Apa di Jakarta?',
    description:
      'Bingung mau ke mana? Yuk, cari tahu Jakarta. Temukan tempat viral, hidden gem, dan kuliner terfavorit.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,300..700;1,9..40,300..700&family=Plus+Jakarta+Sans:ital,wght@0,300..800;1,300..800&display=swap"
          rel="stylesheet"
        />
        <link
          rel="stylesheet"
          href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"
          integrity="sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY="
          crossOrigin=""
        />
      </head>
      <body className="bg-[#FEFCF3] text-stone-800 antialiased selection:bg-[#F9DFDF] selection:text-stone-900 font-sans">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
