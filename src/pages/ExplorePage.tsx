import React, { useEffect, useMemo, useState } from 'react';
import {
  ExternalLink,
  Heart,
  MapPin,
  Search,
  SlidersHorizontal,
  Loader2,
  RefreshCw,
} from 'lucide-react';

type Place = {
  id: number;
  name: string;
  area: string;
  category: string;
  description: string;
  image: string;
  rating: number;
  price: string;
  tags: string[];
  lat: number;
  lng: number;
  address?: string;
  mapsUrl?: string;
  source?: 'OpenStreetMap' | 'LOKA AI';
};

type OSMElement = {
  type: 'node' | 'way' | 'relation';
  id: number;
  lat?: number;
  lon?: number;
  center?: {
    lat: number;
    lon: number;
  };
  tags?: Record<string, string>;
};

type OverpassResponse = {
  elements?: OSMElement[];
};

/* =========================================================
   KONFIGURASI
========================================================= */

const OVERPASS_ENDPOINTS = [
  'https://ovp.dresel.systems/api-as/interpreter',
  'https://overpass.private.coffee/api/interpreter',
  'https://overpass-api.de/api/interpreter',
];

/*
 * Bounding box Jakarta.
 *
 * south, west, north, east
 */
const JAKARTA_BOUNDS = {
  south: -6.374,
  west: 106.65,
  north: -6.05,
  east: 107.05,
};

const CATEGORIES = [
  'Semua',
  'Kuliner',
  'Cafe',
  'Hidden Gem',
  'Tempat Foto',
  'Taman',
  'Museum',
  'Belanja',
  'Hiburan',
];

const AREAS = [
  'Semua Wilayah',
  'Jakarta Selatan',
  'Jakarta Pusat',
  'Jakarta Barat',
  'Jakarta Utara',
  'Jakarta Timur',
];

/* =========================================================
   GAMBAR FALLBACK
========================================================= */

const CATEGORY_IMAGES: Record<string, string> = {
  Kuliner:
    'https://images.unsplash.com/photo-1515003197210-e0cd71810b5f?auto=format&fit=crop&w=900&q=80',

  Cafe:
    'https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?auto=format&fit=crop&w=900&q=80',

  Taman:
    'https://images.unsplash.com/photo-1441974231531-c6227db76b6e?auto=format&fit=crop&w=900&q=80',

  Museum:
    'https://images.unsplash.com/photo-1561214115-f2f134cc4912?auto=format&fit=crop&w=900&q=80',

  Belanja:
    'https://images.unsplash.com/photo-1555529669-e69e7aa0ba9a?auto=format&fit=crop&w=900&q=80',

  Hiburan:
    'https://images.unsplash.com/photo-1503095396549-807759245b35?auto=format&fit=crop&w=900&q=80',

  'Tempat Foto':
    'https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&w=900&q=80',

  'Hidden Gem':
    'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=900&q=80',
};

const DEFAULT_IMAGE =
  'https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&w=900&q=80';

const PLACE_CACHE = new Map<string, { places: Place[]; timestamp: number }>();
const PLACE_CACHE_TTL = 5 * 60 * 1000;

/*
 * Backend Loka AI.
 * Groq API key tetap berada di server.ts.
 *
 * Memakai hostname halaman yang sedang dibuka (bukan "localhost" tetap)
 * supaya tetap jalan saat web dibuka dari HP lewat IP 192.168.x.x.
 */
const LOKA_AI_ENDPOINT = `http://${
  typeof window !== 'undefined' ? window.location.hostname : 'localhost'
}:3001/api/groq`;

/* =========================================================
   HELPER
========================================================= */

function cleanText(value?: string): string {
  if (!value) {
    return '';
  }

  return value
    .replace(/<[^>]*>/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/* =========================================================
   HAPUS DATA TEMPAT DUPLIKAT
   ========================================================= */

function deduplicatePlaces(
  places: Place[]
): Place[] {
  const seen = new Set<number>();

  return places.filter((place) => {
    if (seen.has(place.id)) {
      return false;
    }

    seen.add(place.id);
    return true;
  });
}

/* =========================================================
   ID TEMPAT
========================================================= */

function hashString(raw: string): number {
  let hash = 0;

  for (let i = 0; i < raw.length; i++) {
    hash =
      (hash << 5) -
      hash +
      raw.charCodeAt(i);

    hash |= 0;
  }

  return Math.abs(hash);
}

function createPlaceId(
  type: string,
  id: number
): number {
  return hashString(`${type}-${id}`);
}

/* =========================================================
   DETEKSI WILAYAH JAKARTA
========================================================= */

function detectArea(
  tags: Record<string, string>,
  lat?: number,
  lng?: number
): string {
  const text = [
    tags['addr:city_district'],
    tags['addr:suburb'],
    tags['addr:district'],
    tags['addr:neighbourhood'],
    tags['addr:quarter'],
    tags['addr:street'],
    tags['name'],
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();

  /* Jakarta Selatan */

  if (
    text.includes('jakarta selatan') ||
    text.includes('south jakarta') ||
    text.includes('tebet') ||
    text.includes('kebayoran') ||
    text.includes('kemang') ||
    text.includes('setiabudi') ||
    text.includes('pasar minggu') ||
    text.includes('pancoran') ||
    text.includes('mampang') ||
    text.includes('cipete') ||
    text.includes('cilandak') ||
    text.includes('pesanggrahan') ||
    text.includes('jagakarsa')
  ) {
    return 'Jakarta Selatan';
  }

  /* Jakarta Pusat */

  if (
    text.includes('jakarta pusat') ||
    text.includes('central jakarta') ||
    text.includes('menteng') ||
    text.includes('tanah abang') ||
    text.includes('gambir') ||
    text.includes('senen') ||
    text.includes('kemayoran') ||
    text.includes('sawah besar') ||
    text.includes('cempaka putih') ||
    text.includes('johar baru') ||
    text.includes('bungur')
  ) {
    return 'Jakarta Pusat';
  }

  /* Jakarta Barat */

  if (
    text.includes('jakarta barat') ||
    text.includes('west jakarta') ||
    text.includes('kebon jeruk') ||
    text.includes('palmerah') ||
    text.includes('grogol') ||
    text.includes('tambora') ||
    text.includes('taman sari') ||
    text.includes('cengkareng') ||
    text.includes('kalideres') ||
    text.includes('kembangan') ||
    text.includes('duri')
  ) {
    return 'Jakarta Barat';
  }

  /* Jakarta Utara */

  if (
    text.includes('jakarta utara') ||
    text.includes('north jakarta') ||
    text.includes('pik') ||
    text.includes('pluit') ||
    text.includes('kelapa gading') ||
    text.includes('tanjung priok') ||
    text.includes('penjaringan') ||
    text.includes('koja') ||
    text.includes('cilincing') ||
    text.includes('kapuk')
  ) {
    return 'Jakarta Utara';
  }

  /* Jakarta Timur */

  if (
    text.includes('jakarta timur') ||
    text.includes('east jakarta') ||
    text.includes('jatinegara') ||
    text.includes('rawamangun') ||
    text.includes('cawang') ||
    text.includes('matraman') ||
    text.includes('cakung') ||
    text.includes('duren sawit') ||
    text.includes('pulogadung') ||
    text.includes('ciracas') ||
    text.includes('kramat jati') ||
    text.includes('pasar rebo') ||
    text.includes('cipayung')
  ) {
    return 'Jakarta Timur';
  }

  /*
   * Kalau alamat OSM tidak lengkap,
   * gunakan posisi geografis sebagai perkiraan.
   */

  if (
    typeof lat === 'number' &&
    typeof lng === 'number'
  ) {
    if (lng < 106.77) {
      return 'Jakarta Barat';
    }

    if (lng > 106.87) {
      return 'Jakarta Timur';
    }

    if (lat < -6.25) {
      return 'Jakarta Selatan';
    }

    if (lat > -6.15) {
      return 'Jakarta Utara';
    }

    return 'Jakarta Pusat';
  }

  return 'Jakarta Pusat';
}

/* =========================================================
   DETEKSI KATEGORI
========================================================= */

function detectCategory(
  tags: Record<string, string>
): string {
  const amenity =
    (tags.amenity || '').toLowerCase();

  const tourism =
    (tags.tourism || '').toLowerCase();

  const leisure =
    (tags.leisure || '').toLowerCase();

  const shop =
    (tags.shop || '').toLowerCase();

  const historic =
    (tags.historic || '').toLowerCase();

  const sport =
    (tags.sport || '').toLowerCase();

  const name =
    (tags.name || '').toLowerCase();

  /*
   * CAFE
   *
   * Harus dicek sebelum Kuliner.
   */

  if (
    amenity === 'cafe' ||
    amenity === 'coffee_shop' ||
    name.includes('coffee') ||
    name.includes('cafe') ||
    name.includes('kopi')
  ) {
    return 'Cafe';
  }

  /* MUSEUM */

  if (
    tourism === 'museum' ||
    tourism === 'gallery' ||
    historic === 'museum'
  ) {
    return 'Museum';
  }

  /* TAMAN */

  if (
    leisure === 'park' ||
    leisure === 'garden' ||
    leisure === 'nature_reserve' ||
    leisure === 'recreation_ground' ||
    leisure === 'pitch'
  ) {
    return 'Taman';
  }

  /* BELANJA */

  if (
    shop ||
    tourism === 'mall' ||
    tourism === 'marketplace'
  ) {
    return 'Belanja';
  }

  /* HIBURAN */

  if (
    tourism === 'theme_park' ||
    tourism === 'attraction' ||
    tourism === 'zoo' ||
    tourism === 'aquarium' ||
    sport ||
    leisure === 'sports_centre'
  ) {
    return 'Hiburan';
  }

  /* TEMPAT FOTO */

  if (
    tourism === 'viewpoint' ||
    tourism === 'picnic_site' ||
    tourism === 'artwork'
  ) {
    return 'Tempat Foto';
  }

  /* KULINER */

  if (
    amenity === 'restaurant' ||
    amenity === 'fast_food' ||
    amenity === 'food_court' ||
    amenity === 'bar' ||
    amenity === 'pub' ||
    amenity === 'biergarten'
  ) {
    return 'Kuliner';
  }

  /*
   * Data yang tidak masuk kategori utama
   * dimasukkan ke Hidden Gem.
   */

  return 'Hidden Gem';
}

/* =========================================================
   DETEKSI HARGA
========================================================= */

function detectPrice(
  tags: Record<string, string>
): string {
  const fee =
    (tags.fee || '').toLowerCase();

  if (
    fee === 'no' ||
    fee === 'free' ||
    fee === 'gratis'
  ) {
    return 'Gratis';
  }

  const price =
    tags.charge ||
    tags['fee:amount'] ||
    tags.price;

  if (price) {
    return cleanText(price);
  }

  return 'Cek harga';
}

/* =========================================================
   DETEKSI GAMBAR
========================================================= */

function detectImage(
  tags: Record<string, string>,
  category: string
): string {
  const image =
    tags.image ||
    tags['image:0'] ||
    tags.wikimedia ||
    tags['wikimedia:image'];

  if (image) {
    if (image.startsWith('http')) {
      return image;
    }

    if (
      image.startsWith('File:')
    ) {
      const fileName = image
        .replace(/^File:/i, '')
        .replace(/ /g, '_');

      return `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(
        fileName
      )}`;
    }
  }

  return (
    CATEGORY_IMAGES[category] ||
    DEFAULT_IMAGE
  );
}


/* =========================================================
   REAL PLACE IMAGE — WIKIMEDIA COMMONS
========================================================= */

const REAL_IMAGE_CACHE = new Map<string, string | null>();

function isFallbackImage(image: string): boolean {
  return (
    !image ||
    image === DEFAULT_IMAGE ||
    Object.values(CATEGORY_IMAGES).includes(image)
  );
}

async function fetchRealPlaceImage(
  placeName: string,
  signal?: AbortSignal
): Promise<string | null> {
  const cleanName = cleanText(placeName);

  if (!cleanName) {
    return null;
  }

  const cacheKey = cleanName.toLowerCase();

  if (REAL_IMAGE_CACHE.has(cacheKey)) {
    return REAL_IMAGE_CACHE.get(cacheKey) || null;
  }

  const searches = [
    `${cleanName} Jakarta`,
    cleanName,
  ];

  for (const searchTerm of searches) {
    if (signal?.aborted) {
      return null;
    }

    try {
      const url =
        'https://commons.wikimedia.org/w/api.php' +
        '?action=query' +
        '&generator=search' +
        `&gsrsearch=${encodeURIComponent(searchTerm)}` +
        '&gsrnamespace=6' +
        '&gsrlimit=8' +
        '&prop=imageinfo' +
        '&iiprop=url' +
        '&iiurlwidth=900' +
        '&format=json' +
        '&origin=*';

      const response = await fetch(url, {
        method: 'GET',
        signal,
        headers: {
          Accept: 'application/json',
        },
      });

      if (!response.ok) {
        continue;
      }

      const data = await response.json();

      const pages = Object.values(
        data?.query?.pages || {}
      ) as Array<{
        title?: string;
        imageinfo?: Array<{
          thumburl?: string;
          url?: string;
        }>;
      }>;

      const normalizedName = cleanName
        .toLowerCase()
        .replace(/[^\p{L}\p{N}]+/gu, ' ')
        .trim();

      const nameWords = normalizedName
        .split(/\s+/)
        .filter((word) => word.length >= 3);

      const candidates = pages
        .map((page) => {
          const title = cleanText(
            page.title || ''
          )
            .replace(/^File:/i, '')
            .replace(/\.[a-z0-9]{2,5}$/i, '')
            .toLowerCase();

          const image =
            page.imageinfo?.[0]?.thumburl ||
            page.imageinfo?.[0]?.url ||
            '';

          if (!image) {
            return null;
          }

          const matchingWords =
            nameWords.filter((word) =>
              title.includes(word)
            ).length;

          const exactBonus =
            title.includes(normalizedName)
              ? 10
              : 0;

          return {
            image,
            score:
              exactBonus +
              matchingWords,
          };
        })
        .filter(
          (
            item
          ): item is {
            image: string;
            score: number;
          } => Boolean(item)
        )
        .sort(
          (a, b) =>
            b.score - a.score
        );

      /*
       * Hindari mengambil foto yang sama sekali tidak
       * berkaitan dengan nama tempat.
       */
      const best = candidates[0];

      if (
        best &&
        best.score >=
          Math.max(
            1,
            Math.ceil(nameWords.length * 0.4)
          )
      ) {
        REAL_IMAGE_CACHE.set(
          cacheKey,
          best.image
        );

        return best.image;
      }
    } catch {
      /*
       * Wikimedia hanya sumber gambar tambahan.
       * Jika gagal, lanjut ke fallback dan jangan
       * membuat Explore error.
       */
    }
  }

  REAL_IMAGE_CACHE.set(
    cacheKey,
    null
  );

  return null;
}

/*
 * Cari foto asli di background. Tiap foto yang ketemu langsung
 * dikirim lewat onImage, jadi kartu tidak perlu menunggu semuanya.
 */
async function enrichPlaceImages(
  places: Place[],
  signal: AbortSignal,
  onImage: (id: number, url: string) => void
): Promise<void> {
  /* Kalau OSM sudah punya foto asli, pertahankan. */
  const targets = places.filter((place) =>
    isFallbackImage(place.image)
  );

  /* Beberapa sekaligus supaya Wikimedia tidak terbebani. */
  const batchSize = 6;

  for (let start = 0; start < targets.length; start += batchSize) {
    if (signal.aborted) {
      return;
    }

    await Promise.all(
      targets.slice(start, start + batchSize).map(async (place) => {
        const url = await fetchRealPlaceImage(place.name, signal);

        if (url && !signal.aborted) {
          onImage(place.id, url);
        }
      })
    );
  }
}

/* =========================================================
   OSM -> PLACE
========================================================= */

function osmToPlace(
  element: OSMElement
): Place | null {
  const tags = element.tags || {};

  const name = cleanText(
    tags.name ||
      tags['name:id'] ||
      tags['name:en']
  );

  if (!name) {
    return null;
  }

  const lat =
    element.lat ??
    element.center?.lat;

  const lng =
    element.lon ??
    element.center?.lon;

  if (
    typeof lat !== 'number' ||
    typeof lng !== 'number'
  ) {
    return null;
  }

  const category =
    detectCategory(tags);

  const area =
    detectArea(
      tags,
      lat,
      lng
    );

  const addressParts = [
    tags['addr:housenumber'],
    tags['addr:street'],
    tags['addr:suburb'],
    tags['addr:city_district'],
    tags['addr:city'],
  ].filter(Boolean);

  const address =
    addressParts.length > 0
      ? addressParts.join(', ')
      : area;

  const description =
    cleanText(
      tags.description ||
        tags['description:id'] ||
        tags['description:en']
    ) ||
    `${category} di ${address}. Tempat ini ditemukan secara otomatis dari data OpenStreetMap.`;

  const placeTags = [
    category,
    area,
    tags.cuisine,
    tags.brand,
    tags.operator,
    tags.tourism,
    tags.leisure,
  ]
    .filter(Boolean)
    .map((item) =>
      cleanText(item)
    );

  return {
    id: createPlaceId(
      element.type,
      element.id
    ),

    name,

    area,

    category,

    description,

    image: detectImage(
      tags,
      category
    ),

    /*
     * OpenStreetMap tidak menyediakan rating
     * Google-style secara konsisten.
     *
     * Jadi jangan membuat rating palsu.
     */

    rating: 0,

    price:
      detectPrice(tags),

    tags: Array.from(
      new Set(placeTags)
    ).slice(0, 5),

    lat,

    lng,

    source:
      'OpenStreetMap',
  };
}

/* =========================================================
   OVERPASS QUERY
========================================================= */

function buildOverpassQuery(
  search: string,
  category: string
): string {
  const {
    south,
    west,
    north,
    east,
  } = JAKARTA_BOUNDS;

  const bbox =
    `(${south},${west},${north},${east})`;

  /*
   * SEARCH DI LOKA = NAMA TEMPAT / NAMA AREA
   *
   * Contoh keyword yang memang boleh diketik user:
   * - Blok M
   * - Kwitang
   * - Tebet
   * - Tebet Eco Park
   * - Kota Tua
   *
   * Keyword TIDAK dibuat oleh AI dan TIDAK berasal dari daftar
   * keyword buatan aplikasi. Keyword langsung berasal dari input user
   * dan dicari pada field "name" OpenStreetMap.
   */
  const rawSearch = search.trim();

  /*
   * Escape karakter regex, tetapi spasi diubah menjadi .* supaya:
   *
   * "tebet ecopark"
   * juga bisa menemukan:
   * "Tebet Eco Park"
   *
   * tanpa mengubah keyword user menjadi nama tempat buatan aplikasi.
   */
  const searchRegex = rawSearch
    .split(/\s+/)
    .filter(Boolean)
    .map((part) =>
      part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    )
    .join('.*');

  const nameSearchFilter = rawSearch
    ? `["name"~"${searchRegex}",i]`
    : `["name"]`;

  /*
   * Kalau user mengetik keyword, JANGAN mengambil daftar tempat random
   * lalu berharap Groq menemukan keyword tersebut.
   *
   * Cari langsung nama tempat / nama area di OpenStreetMap.
   */
  let filters = '';

  if (rawSearch) {
    filters = `
      /* Nama tempat / venue */
      nwr${nameSearchFilter}${bbox};

      /* Nama area Jakarta seperti Blok M, Kwitang, Tebet, dll. */
      nwr${nameSearchFilter}["place"~"neighbourhood|suburb|quarter|district|town|village",i]${bbox};

      /* Nama brand/objek yang juga umum muncul di peta */
      nwr["brand"~"${searchRegex}",i]${bbox};
      nwr["official_name"~"${searchRegex}",i]${bbox};
    `;
  } else {
    /*
     * Saat search kosong, baru tampilkan discovery umum berdasarkan
     * kategori.
     */
    filters = `
      nwr["name"]["amenity"~"restaurant|fast_food|food_court|cafe"]${bbox};
      nwr["name"]["tourism"~"museum|gallery|attraction|viewpoint"]${bbox};
      nwr["name"]["leisure"~"park|garden"]${bbox};
    `;

    if (category === 'Kuliner') {
      filters = `
        nwr["name"]["amenity"~"restaurant|fast_food|food_court|bar|pub|biergarten"]${bbox};
      `;
    } else if (category === 'Cafe') {
      filters = `
        nwr["name"]["amenity"="cafe"]${bbox};
      `;
    } else if (category === 'Taman') {
      filters = `
        nwr["name"]["leisure"~"park|garden|nature_reserve|recreation_ground"]${bbox};
      `;
    } else if (category === 'Museum') {
      filters = `
        nwr["name"]["tourism"~"museum|gallery"]${bbox};
      `;
    } else if (category === 'Belanja') {
      filters = `
        nwr["name"]["shop"]${bbox};
        nwr["name"]["tourism"="mall"]${bbox};
      `;
    } else if (category === 'Hiburan') {
      filters = `
        nwr["name"]["tourism"~"attraction|theme_park|zoo|aquarium"]${bbox};
        nwr["name"]["leisure"="sports_centre"]${bbox};
      `;
    } else if (category === 'Tempat Foto') {
      filters = `
        nwr["name"]["tourism"~"viewpoint|artwork|picnic_site"]${bbox};
      `;
    } else if (category === 'Hidden Gem') {
      filters = `
        nwr["name"]["tourism"~"attraction|viewpoint|artwork"]${bbox};
        nwr["name"]["leisure"~"park|garden"]${bbox};
      `;
    }
  }

  return `
    [out:json][timeout:15];
    (
      ${filters}
    );
    out center tags 80;
  `;
}

/* =========================================================
   FETCH SATU OVERPASS SERVER
========================================================= */

async function fetchFromOverpassEndpoint(
  endpoint: string,
  query: string,
  signal: AbortSignal
): Promise<Place[]> {
  /*
   * Pakai GET supaya request Explore tidak bergantung pada
   * preflight POST/CORS. Instance dresel menyatakan CORS terbuka.
   */
  const url = `${endpoint}?data=${encodeURIComponent(query)}`;

  const response = await fetch(url, {
    method: 'GET',
    signal,
    headers: {
      Accept: 'application/json',
    },
  });

  if (!response.ok) {
    throw new Error(`Overpass HTTP ${response.status}`);
  }

  const data = (await response.json()) as OverpassResponse;

  if (!Array.isArray(data.elements)) {
    return [];
  }

  return data.elements
    .map(osmToPlace)
    .filter((place): place is Place => place !== null);
}

/* =========================================================
   FETCH JAKARTA PLACES
========================================================= */

async function fetchJakartaPlaces(
  search: string,
  category: string,
  signal: AbortSignal
): Promise<Place[]> {
  const cacheKey = `${search.trim().toLowerCase()}|${category}`;
  const cached = PLACE_CACHE.get(cacheKey);

  if (
    cached &&
    Date.now() - cached.timestamp < PLACE_CACHE_TTL
  ) {
    return cached.places;
  }

  const query = buildOverpassQuery(
    search,
    category
  );

  /*
   * Jangan menunggu server satu per satu.
   *
   * Sebelumnya:
   * server A -> tunggu 16 detik
   * server B -> tunggu 16 detik
   * server C -> tunggu 16 detik
   *
   * Akibatnya browser bisa terlihat loading hampir 1 menit.
   *
   * Sekarang semua endpoint dicoba bersamaan dan kita
   * mengambil hasil pertama yang benar-benar mengembalikan
   * tempat.
   */
  const controllers =
    OVERPASS_ENDPOINTS.map(
      () => new AbortController()
    );

  const removeParentListeners: Array<
    () => void
  > = [];

  const promises =
    OVERPASS_ENDPOINTS.map(
      (endpoint, index) => {
        const controller =
          controllers[index];

        const abortFromParent =
          () => controller.abort();

        signal.addEventListener(
          'abort',
          abortFromParent,
          { once: true }
        );

        removeParentListeners.push(
          () =>
            signal.removeEventListener(
              'abort',
              abortFromParent
            )
        );

        const timeoutId =
          window.setTimeout(
            () => controller.abort(),
            12000
          );

        return fetchFromOverpassEndpoint(
          endpoint,
          query,
          controller.signal
        )
          .then((places) => {
            window.clearTimeout(
              timeoutId
            );

            if (
              places.length === 0
            ) {
              const empty = new Error(
                `Overpass ${endpoint} mengembalikan 0 tempat.`
              );

              empty.name = 'EmptyOverpassResult';

              throw empty;
            }

            return places;
          })
          .finally(() => {
            window.clearTimeout(
              timeoutId
            );
          });
      }
    );

  try {
    const places =
      await Promise.any(
        promises
      );

    if (signal.aborted) {
      throw new DOMException(
        'Request dibatalkan',
        'AbortError'
      );
    }

    const finalPlaces =
      deduplicatePlaces(
        places
      ).slice(0, 60);

    PLACE_CACHE.set(
      cacheKey,
      {
        places: finalPlaces,
        timestamp: Date.now(),
      }
    );

    /*
     * Begitu satu server berhasil, hentikan server lainnya.
     */
    controllers.forEach(
      (controller) =>
        controller.abort()
    );

    return finalPlaces;
  } catch (error) {
    if (signal.aborted) {
      throw new DOMException(
        'Request dibatalkan',
        'AbortError'
      );
    }

    /*
     * Kalau penyebabnya hanya "0 tempat" (bukan server mati),
     * itu hasil kosong yang valid, BUKAN error.
     * Contoh: "ramen di Blok M" tidak cocok dengan nama apa pun di OSM.
     */
    const failures =
      error instanceof AggregateError
        ? error.errors
        : [error];

    if (
      failures.some(
        (failure) =>
          failure instanceof Error &&
          failure.name === 'EmptyOverpassResult'
      )
    ) {
      return [];
    }

    console.error(
      'Semua endpoint Overpass gagal:',
      error
    );

    throw new Error(
      'Server data OpenStreetMap sedang tidak merespons. Silakan coba Muat Ulang.'
    );
  } finally {
    removeParentListeners.forEach(
      (remove) => remove()
    );

    controllers.forEach(
      (controller) =>
        controller.abort()
    );
  }
}

/* =========================================================
   LOKA AI (GROQ) — CLIENT
========================================================= */

type AiStatus = 'idle' | 'loading' | 'done' | 'error';

type AiResult = {
  message: string;
  places: Place[];
};

const VALID_AREAS = [
  'Jakarta Selatan',
  'Jakarta Pusat',
  'Jakarta Barat',
  'Jakarta Utara',
  'Jakarta Timur',
];

const AI_CACHE = new Map<
  string,
  { result: AiResult; timestamp: number }
>();

const AI_CACHE_TTL = 10 * 60 * 1000;

/* Server menyerah di 55 detik, frontend menunggu sedikit lebih lama. */
const AI_TIMEOUT_MS = 65_000;

function isAbortError(error: unknown): boolean {
  return (
    error instanceof DOMException && error.name === 'AbortError'
  );
}

function normalizeName(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

function normalizeAiCategory(raw: string): string {
  if (CATEGORIES.includes(raw) && raw !== 'Semua') {
    return raw;
  }

  const text = raw.toLowerCase();

  if (/cafe|kafe|kopi|coffee/.test(text)) return 'Cafe';
  if (/kuliner|makan|restoran|restaurant|food|warung|bakso|ramen/.test(text))
    return 'Kuliner';
  if (/museum|galeri|gallery/.test(text)) return 'Museum';
  if (/taman|park|garden/.test(text)) return 'Taman';
  if (/belanja|mall|pasar|shop|market/.test(text)) return 'Belanja';
  if (/hiburan|wisata|attraction|rekreasi/.test(text)) return 'Hiburan';
  if (/foto|spot|view/.test(text)) return 'Tempat Foto';

  return 'Hidden Gem';
}

function getMapsUrl(place: Place): string {
  if (place.mapsUrl) {
    return place.mapsUrl;
  }

  if (place.lat && place.lng) {
    return `https://www.google.com/maps/search/?api=1&query=${place.lat},${place.lng}`;
  }

  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    `${place.name} Jakarta`
  )}`;
}

/*
 * Ubah tempat dari Groq (hasil web search) menjadi Place.
 *
 * imageUrl dari model SENGAJA diabaikan: URL gambar dari LLM sering
 * tidak valid. Foto dicari lewat Wikimedia (enrichPlaceImages).
 */
function aiPlaceToPlace(raw: any): Place | null {
  const name = cleanText(typeof raw?.name === 'string' ? raw.name : '');

  if (!name) {
    return null;
  }

  const address = cleanText(
    typeof raw?.address === 'string' ? raw.address : ''
  );

  const lat = typeof raw?.lat === 'number' ? raw.lat : undefined;
  const lng = typeof raw?.lng === 'number' ? raw.lng : undefined;

  const category = normalizeAiCategory(
    typeof raw?.category === 'string' ? raw.category : ''
  );

  let area = VALID_AREAS.includes(raw?.area) ? (raw.area as string) : '';

  if (!area && lat !== undefined && lng !== undefined) {
    area = detectArea({ 'addr:street': address, name }, lat, lng);
  }

  const rating =
    typeof raw?.rating === 'number' && raw.rating > 0 && raw.rating <= 5
      ? raw.rating
      : 0;

  const tags = Array.isArray(raw?.tags)
    ? (raw.tags as unknown[])
        .filter((tag): tag is string => typeof tag === 'string')
        .map((tag) => cleanText(tag))
        .filter(Boolean)
    : [];

  return {
    id: createPlaceId('loka-ai', hashString(normalizeName(name))),
    name,
    area,
    address,
    category,
    description:
      cleanText(
        typeof raw?.description === 'string' ? raw.description : ''
      ) || `${category} di ${area || 'Jakarta'}.`,
    image: CATEGORY_IMAGES[category] || DEFAULT_IMAGE,
    rating,
    price: cleanText(typeof raw?.price === 'string' ? raw.price : '') ||
      'Cek harga',
    tags: Array.from(new Set([category, area, ...tags].filter(Boolean))).slice(
      0,
      5
    ),
    lat: lat ?? 0,
    lng: lng ?? 0,
    mapsUrl:
      typeof raw?.mapsUrl === 'string' && raw.mapsUrl.startsWith('http')
        ? raw.mapsUrl
        : undefined,
    source: 'LOKA AI',
  };
}

async function askLokaAi(
  params: { query: string; area: string; category: string },
  signal: AbortSignal
): Promise<AiResult> {
  const cacheKey = [
    params.query.toLowerCase(),
    params.area,
    params.category,
  ].join('|');

  const cached = AI_CACHE.get(cacheKey);

  if (cached && Date.now() - cached.timestamp < AI_CACHE_TTL) {
    return cached.result;
  }

  const controller = new AbortController();
  const abortFromParent = () => controller.abort();

  signal.addEventListener('abort', abortFromParent, { once: true });

  const timeoutId = window.setTimeout(
    () => controller.abort(),
    AI_TIMEOUT_MS
  );

  try {
    const response = await fetch(LOKA_AI_ENDPOINT, {
      method: 'POST',
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        query: params.query,
        area:
          params.area !== 'Semua Wilayah' ? params.area : '',
        category:
          params.category !== 'Semua' ? params.category : '',
      }),
    });

    const text = await response.text();

    let data: any = {};

    try {
      data = text ? JSON.parse(text) : {};
    } catch {
      throw new Error(
        `Server Loka tidak membalas JSON (HTTP ${response.status}).`
      );
    }

    if (!response.ok || data.success === false) {
      throw new Error(data?.error || `HTTP ${response.status}`);
    }

    const places = (Array.isArray(data.places) ? data.places : [])
      .map(aiPlaceToPlace)
      .filter((place: Place | null): place is Place => place !== null);

    const result: AiResult = {
      message:
        typeof data.message === 'string' ? data.message.trim() : '',
      places,
    };

    if (places.length > 0) {
      AI_CACHE.set(cacheKey, { result, timestamp: Date.now() });
    }

    return result;
  } catch (error) {
    /* Timeout kita sendiri (bukan dibatalkan oleh user). */
    if (!signal.aborted && controller.signal.aborted) {
      throw new Error(
        'LOKA AI terlalu lama merespons. Coba lagi dalam beberapa saat.'
      );
    }

    if (error instanceof TypeError) {
      throw new Error(
        `Tidak bisa terhubung ke backend Loka (${LOKA_AI_ENDPOINT}). Pastikan server.ts sedang berjalan.`
      );
    }

    throw error;
  } finally {
    window.clearTimeout(timeoutId);
    signal.removeEventListener('abort', abortFromParent);
  }
}

/* =========================================================
   COMPONENT
========================================================= */

export const ExplorePage: React.FC = () => {
  const [search, setSearch] = useState('');
  const [selectedArea, setSelectedArea] = useState('Semua Wilayah');
  const [selectedCategory, setSelectedCategory] = useState('Semua');

  /* Hasil dari OpenStreetMap (cepat, tampil duluan). */
  const [osmPlaces, setOsmPlaces] = useState<Place[]>([]);

  /* Hasil dari LOKA AI / Groq browser search (lebih lambat, di background). */
  const [aiPlaces, setAiPlaces] = useState<Place[]>([]);

  /* Foto asli dari Wikimedia, diisi bertahap: id tempat -> url. */
  const [images, setImages] = useState<Record<number, string>>({});

  const [favorites, setFavorites] = useState<number[]>([]);

  /*
   * Pencarian HANYA jalan setelah user menekan tombol "Cari" (atau Enter).
   * Selama submitted === null, halaman diam dan tidak ada request apa pun.
   */
  const [submitted, setSubmitted] = useState<{
    search: string;
    category: string;
    area: string;
    nonce: number;
  } | null>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const [aiStatus, setAiStatus] = useState<AiStatus>('idle');
  const [aiMessage, setAiMessage] = useState('');

  /* =====================================================
     EFFECT 1 — OPENSTREETMAP

     Hasil langsung ditampilkan begitu ada. Foto dan AI
     TIDAK ditunggu lagi.

     Filter wilayah dikerjakan di client, jadi
     selectedArea tidak perlu memicu request baru.
  ===================================================== */

  useEffect(() => {
    if (!submitted) {
      setOsmPlaces([]);
      setError('');
      setLoading(false);
      setLastUpdated(null);
      return;
    }

    const controller = new AbortController();
    const { signal } = controller;

    const timer = window.setTimeout(
      async () => {
        setLoading(true);
        setError('');

        try {
          const result = await fetchJakartaPlaces(
            submitted.search,
            submitted.category,
            signal
          );

          if (signal.aborted) {
            return;
          }

          setOsmPlaces(result);
          setLastUpdated(new Date());
          setLoading(false);

          /* Foto dicari di background, kartu muncul dulu. */
          void enrichPlaceImages(
            result.slice(0, 24),
            signal,
            (id, url) =>
              setImages((current) => ({ ...current, [id]: url }))
          );
        } catch (err) {
          if (signal.aborted || isAbortError(err)) {
            return;
          }

          console.error('Gagal mengambil data Explore:', err);

          setOsmPlaces([]);
          setError(
            err instanceof Error
              ? err.message
              : 'Data tempat Jakarta gagal dimuat. Coba tekan Muat Ulang.'
          );
          setLoading(false);
        }
      },
      0
    );

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [submitted]);

  /* =====================================================
     EFFECT 2 — LOKA AI (GROQ)

     Jalan PARALEL dengan OpenStreetMap, hanya saat user
     mengetik keyword. Status loading-nya terpisah, jadi
     halaman tidak ikut "macet" menunggu Groq.
  ===================================================== */

  useEffect(() => {
    setAiPlaces([]);
    setAiMessage('');

    const query = submitted?.search ?? '';

    if (!submitted || query.length < 2) {
      setAiStatus('idle');
      return;
    }

    const { area, category } = submitted;

    const controller = new AbortController();
    const { signal } = controller;

    setAiStatus('loading');

    const timer = window.setTimeout(async () => {
      try {
        const result = await askLokaAi(
          { query, area, category },
          signal
        );

        if (signal.aborted) {
          return;
        }

        setAiPlaces(result.places);
        setAiMessage(result.message);
        setAiStatus('done');

        /* Foto untuk tempat dari AI. */
        void enrichPlaceImages(
          result.places,
          signal,
          (id, url) =>
            setImages((current) => ({ ...current, [id]: url }))
        );
      } catch (err) {
        if (signal.aborted || isAbortError(err)) {
          return;
        }

        console.error('LOKA AI gagal:', err);

        setAiMessage(
          `${
            err instanceof Error
              ? err.message
              : 'Kesalahan tidak diketahui.'
          } Hasil dari OpenStreetMap tetap ditampilkan.`
        );
        setAiStatus('error');
      }
    }, 0);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [submitted]);

  /* =====================================================
     GABUNGKAN HASIL
     Urutan: tempat dari AI -> tempat OSM lainnya.
  ===================================================== */

  const aiNames = useMemo(
    () => new Set(aiPlaces.map((place) => normalizeName(place.name))),
    [aiPlaces]
  );

  const filteredPlaces = useMemo(() => {
    const requestedArea =
      selectedArea !== 'Semua Wilayah' ? selectedArea : '';

    /* Saat OSM sedang dimuat, jangan tampilkan sisa hasil lama. */
    const osm = loading
      ? []
      : osmPlaces.filter(
          (place) =>
            (!requestedArea || place.area === requestedArea) &&
            (selectedCategory === 'Semua' ||
              place.category === selectedCategory)
        );

    /*
     * Tempat yang ditemukan AI sekaligus ada di OSM:
     * pakai versi OSM (punya koordinat) dan taruh paling atas.
     */
    const promoted = osm.filter((place) =>
      aiNames.has(normalizeName(place.name))
    );

    const promotedNames = new Set(
      promoted.map((place) => normalizeName(place.name))
    );

    const aiOnly = aiPlaces.filter(
      (place) => !promotedNames.has(normalizeName(place.name))
    );

    const rest = osm.filter(
      (place) => !aiNames.has(normalizeName(place.name))
    );

    return [...aiOnly, ...promoted, ...rest];
  }, [
    osmPlaces,
    aiPlaces,
    aiNames,
    loading,
    selectedArea,
    selectedCategory,
  ]);

  /* =====================================================
     ACTIONS
  ===================================================== */

  const toggleFavorite = (id: number) => {
    setFavorites((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id]
    );
  };

  const openMaps = (place: Place) => {
    window.open(getMapsUrl(place), '_blank', 'noopener,noreferrer');
  };

  const runSearch = () => {
    setSubmitted((current) => ({
      search: search.trim(),
      category: selectedCategory,
      area: selectedArea,
      nonce: (current?.nonce ?? 0) + 1,
    }));
  };

  const resetFilters = () => {
    setSearch('');
    setSelectedArea('Semua Wilayah');
    setSelectedCategory('Semua');
    setSubmitted(null);
  };

  const reloadPlaces = () => {
    if (!submitted) {
      return;
    }

    /* "Muat Ulang" harus benar-benar mengambil data baru. */
    PLACE_CACHE.clear();
    AI_CACHE.clear();
    REAL_IMAGE_CACHE.clear();
    setSubmitted({ ...submitted, nonce: submitted.nonce + 1 });
  };

  const trimmedSearch = submitted?.search ?? '';

  const aiStatusText =
    aiStatus === 'loading'
      ? `LOKA AI sedang mencari "${trimmedSearch}" di web (sekitar 10–40 detik). Hasil OpenStreetMap sudah bisa kamu lihat lebih dulu.`
      : aiStatus === 'done'
        ? aiPlaces.length > 0
          ? `LOKA AI menemukan ${aiPlaces.length} tempat dari web dan menaruhnya di urutan teratas.`
          : 'LOKA AI tidak menemukan tempat yang cocok dari web.'
        : 'LOKA AI belum bisa dipakai saat ini.';

  /* =====================================================
     RENDER
  ===================================================== */

  return (
    <main className="min-h-screen bg-[#FEFCF3] pt-8 pb-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* HEADER */}

        <div className="mb-8">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#3D5238] mb-3">
            <span>◉</span>
            <span>EKSPORASI LENGKAP</span>
          </div>

          <h1 className="text-4xl md:text-5xl font-bold text-stone-900 tracking-tight">
            Explore Jakarta
          </h1>

          <p className="mt-3 text-stone-600 max-w-2xl">
            Temukan tempat di Jakarta secara otomatis tanpa harus
            menambahkan tempat satu per satu.
          </p>
        </div>

        {/* SEARCH */}

        <div className="flex flex-col lg:flex-row gap-4 mb-8">
          <div className="relative flex-1">
            <Search
              size={20}
              className="absolute left-5 top-1/2 -translate-y-1/2 text-stone-400"
            />

            <input
              type="text"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  runSearch();
                }
              }}
              placeholder="Cari tempat di Jakarta... (contoh: ramen di Blok M)"
              className="w-full h-14 pl-14 pr-5 rounded-2xl border border-stone-200 bg-white outline-none focus:ring-2 focus:ring-[#3D5238]/20 focus:border-[#3D5238] text-stone-800"
            />
          </div>

          <button
            type="button"
            onClick={runSearch}
            disabled={loading}
            className="h-14 px-8 rounded-2xl bg-[#3D5238] text-white font-semibold flex items-center justify-center gap-2 hover:bg-[#33452f] transition disabled:opacity-60"
          >
            <Search size={18} />
            <span>Cari</span>
          </button>

          <button
            type="button"
            onClick={reloadPlaces}
            disabled={loading || !submitted}
            className="h-14 px-5 rounded-2xl bg-white border border-stone-200 text-stone-700 font-semibold flex items-center justify-center gap-2 hover:bg-stone-50 transition disabled:opacity-60"
          >
            {loading ? (
              <Loader2 size={18} className="animate-spin" />
            ) : (
              <RefreshCw size={18} />
            )}

            <span>{loading ? 'Memuat...' : 'Muat Ulang'}</span>
          </button>
        </div>

        {/* MAIN GRID */}

        <div className="grid grid-cols-1 lg:grid-cols-[280px_1fr] gap-8">
          {/* FILTER */}

          <aside className="bg-white rounded-3xl border border-stone-200 p-6 h-fit">
            <div className="flex items-center gap-2 mb-6">
              <SlidersHorizontal size={18} />

              <h2 className="font-bold text-stone-900">
                Filter Pencarian
              </h2>
            </div>

            <div className="mb-7">
              <h3 className="text-xs font-bold uppercase tracking-wider text-stone-400 mb-3">
                Wilayah
              </h3>

              <div className="space-y-1">
                {AREAS.map((area) => (
                  <button
                    key={area}
                    type="button"
                    onClick={() => setSelectedArea(area)}
                    className={`w-full text-left px-4 py-3 rounded-xl text-sm transition ${
                      selectedArea === area
                        ? 'bg-[#EEF3EA] text-[#3D5238] font-semibold'
                        : 'text-stone-600 hover:bg-stone-50'
                    }`}
                  >
                    {area}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-stone-400 mb-3">
                Kategori
              </h3>

              <div className="flex flex-wrap gap-2">
                {CATEGORIES.map((category) => (
                  <button
                    key={category}
                    type="button"
                    onClick={() => setSelectedCategory(category)}
                    className={`px-3 py-2 rounded-full text-xs font-medium transition ${
                      selectedCategory === category
                        ? 'bg-[#3D5238] text-white'
                        : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                    }`}
                  >
                    {category}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={resetFilters}
              className="w-full mt-7 py-3 rounded-xl bg-stone-100 text-stone-700 font-semibold text-sm hover:bg-stone-200 transition"
            >
              Reset Filter
            </button>
          </aside>

          {/* RESULTS */}

          <section>
            {/* LOKA AI STATUS */}

            {aiStatus !== 'idle' && (
              <div className="mb-5 rounded-3xl border border-[#EFE9DF] bg-[#FEFCF3] p-5">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 shrink-0 rounded-2xl bg-[#F9DFDF] flex items-center justify-center text-[#3D5238] font-bold">
                    L
                  </div>

                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h2 className="font-bold text-stone-900">
                        LOKA AI
                      </h2>

                      {aiStatus === 'loading' && (
                        <Loader2
                          size={15}
                          className="animate-spin text-[#3D5238]"
                        />
                      )}
                    </div>

                    <p className="mt-1 text-xs text-stone-500">
                      {aiStatusText}
                    </p>

                    {aiStatus !== 'loading' && aiMessage && (
                      <p className="mt-3 text-sm leading-relaxed text-stone-700 whitespace-pre-line line-clamp-5">
                        {aiMessage}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Result Header */}

            {submitted && (
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-5">
              <p className="text-sm text-stone-600">
                Menampilkan{' '}
                <span className="font-bold text-stone-900">
                  {filteredPlaces.length}
                </span>{' '}
                tempat
              </p>

              <div className="text-sm text-stone-400">
                {lastUpdated
                  ? `Diperbarui ${lastUpdated.toLocaleTimeString('id-ID', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}`
                  : 'Jakarta'}
              </div>
            </div>
            )}

            {/* IDLE: belum ada pencarian */}

            {!submitted && (
              <div className="bg-white border border-stone-200 rounded-3xl p-12 text-center">
                <Search
                  size={40}
                  className="mx-auto text-stone-300 mb-4"
                />

                <h2 className="text-xl font-bold text-stone-800">
                  Mau cari apa di Jakarta?
                </h2>

                <p className="text-stone-500 mt-2 max-w-md mx-auto">
                  Ketik nama tempat, kawasan, atau jenis makanan (contoh:
                  "kopi kenangan", "Blok M", "ramen di Blok M"), lalu
                  klik tombol <span className="font-semibold">Cari</span>.
                </p>
              </div>
            )}

            {/* LOADING (hanya jika belum ada apa pun untuk ditampilkan) */}

            {loading && filteredPlaces.length === 0 && (
              <div className="bg-white border border-stone-200 rounded-3xl p-12 text-center">
                <Loader2
                  size={38}
                  className="mx-auto text-[#3D5238] animate-spin mb-4"
                />

                <h2 className="text-xl font-bold text-stone-800">
                  Sedang mencari tempat di Jakarta
                </h2>

                <p className="text-stone-500 mt-2">
                  LOKA sedang mengambil data destinasi secara otomatis.
                </p>
              </div>
            )}

            {/* MENUNGGU AI (OSM sudah selesai tapi kosong) */}

            {!loading &&
              !error &&
              filteredPlaces.length === 0 &&
              aiStatus === 'loading' && (
                <div className="bg-white border border-stone-200 rounded-3xl p-10 text-center">
                  <Loader2
                    size={30}
                    className="mx-auto text-[#3D5238] animate-spin mb-3"
                  />

                  <h2 className="text-lg font-bold text-stone-800">
                    Menunggu LOKA AI...
                  </h2>

                  <p className="text-stone-500 mt-2 text-sm">
                    Belum ada hasil dari OpenStreetMap untuk keyword ini,
                    jadi LOKA AI sedang mencarinya di web.
                  </p>
                </div>
              )}

            {/* ERROR */}

            {!loading &&
              error &&
              filteredPlaces.length === 0 &&
              aiStatus !== 'loading' && (
                <div className="bg-white border border-stone-200 rounded-3xl p-10 text-center">
                  <div className="w-12 h-12 rounded-full bg-stone-100 mx-auto flex items-center justify-center mb-4">
                    <RefreshCw size={22} className="text-stone-500" />
                  </div>

                  <h2 className="text-xl font-bold text-stone-800">
                    Data belum berhasil dimuat
                  </h2>

                  <p className="text-stone-500 mt-2 max-w-md mx-auto">
                    {error}
                  </p>

                  <button
                    type="button"
                    onClick={reloadPlaces}
                    className="mt-5 px-5 py-3 rounded-xl bg-[#3D5238] text-white font-semibold"
                  >
                    Coba Lagi
                  </button>
                </div>
              )}

            {/* EMPTY */}

            {submitted &&
              !loading &&
              !error &&
              filteredPlaces.length === 0 &&
              aiStatus !== 'loading' && (
                <div className="bg-white border border-stone-200 rounded-3xl p-12 text-center">
                  <Search
                    size={40}
                    className="mx-auto text-stone-300 mb-4"
                  />

                  <h2 className="text-xl font-bold text-stone-800">
                    Tempat tidak ditemukan
                  </h2>

                  <p className="text-stone-500 mt-2">
                    Coba ubah kata kunci atau filter pencarian.
                  </p>

                  <button
                    type="button"
                    onClick={resetFilters}
                    className="mt-5 px-5 py-3 rounded-xl bg-[#3D5238] text-white font-semibold"
                  >
                    Reset Filter
                  </button>
                </div>
              )}

            {/* PLACE CARDS */}

            {filteredPlaces.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                {filteredPlaces.map((place) => {
                  const fromAi = aiNames.has(normalizeName(place.name));

                  const sourceLabel =
                    place.source === 'LOKA AI'
                      ? 'LOKA AI (web)'
                      : fromAi
                        ? 'LOKA AI + OpenStreetMap'
                        : place.source || 'OpenStreetMap';

                  return (
                    <article
                      key={place.id}
                      role="link"
                      tabIndex={0}
                      aria-label={`Buka ${place.name} di Google Maps`}
                      onClick={() => openMaps(place)}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter') {
                          openMaps(place);
                        }
                      }}
                      className="bg-white rounded-3xl overflow-hidden border border-stone-200 hover:shadow-lg transition-shadow cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#3D5238]/40"
                    >
                      {/* Image */}

                      <div className="relative h-56 overflow-hidden bg-stone-100">
                        <img
                          src={images[place.id] || place.image}
                          alt={place.name}
                          className="w-full h-full object-cover"
                          loading="lazy"
                          onError={(event) => {
                            const target = event.currentTarget;

                            /* Hanya ganti sekali, supaya tidak looping. */
                            if (target.dataset.fallback === '1') {
                              return;
                            }

                            target.dataset.fallback = '1';
                            target.src =
                              CATEGORY_IMAGES[place.category] ||
                              DEFAULT_IMAGE;
                          }}
                        />

                        <div className="absolute top-4 left-4">
                          <span className="bg-white/95 px-3 py-1.5 rounded-full text-xs font-semibold text-stone-700">
                            {place.category}
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={(event) => {
                            /* Jangan ikut membuka peta. */
                            event.stopPropagation();
                            toggleFavorite(place.id);
                          }}
                          className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white flex items-center justify-center shadow-sm hover:scale-105 transition-transform"
                          aria-label={`Favoritkan ${place.name}`}
                        >
                          <Heart
                            size={18}
                            className={
                              favorites.includes(place.id)
                                ? 'fill-[#3D5238] text-[#3D5238]'
                                : 'text-stone-700'
                            }
                          />
                        </button>

                        <div className="absolute bottom-4 left-4">
                          <span className="bg-white/95 px-3 py-1.5 rounded-full text-xs font-semibold text-stone-700">
                            {place.price}
                          </span>
                        </div>

                        {place.rating > 0 && (
                          <div className="absolute bottom-4 right-4">
                            <span className="bg-white/95 px-3 py-1.5 rounded-full text-xs font-semibold text-stone-700">
                              ★ {place.rating.toFixed(1)}
                            </span>
                          </div>
                        )}
                      </div>

                      {/* Content */}

                      <div className="p-5">
                        <div className="flex items-center gap-1.5 text-xs text-stone-500 mb-2">
                          <MapPin size={14} className="shrink-0" />

                          <span className="truncate">
                            {place.address || place.area || 'Jakarta'}
                          </span>
                        </div>

                        <h3 className="text-xl font-bold text-stone-900 line-clamp-1">
                          {place.name}
                        </h3>

                        <p className="mt-2 text-sm text-stone-500 leading-relaxed line-clamp-2">
                          {place.description}
                        </p>

                        <div className="flex flex-wrap gap-2 mt-4">
                          {place.tags.map((tag, index) => (
                            <span
                              key={`${tag}-${index}`}
                              className="px-2.5 py-1 rounded-full bg-stone-100 text-xs text-stone-600"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>

                        <div className="mt-4 pt-4 border-t border-stone-100 flex items-center justify-between gap-3">
                          <a
                            href={getMapsUrl(place)}
                            onClick={(event) => event.stopPropagation()}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-semibold text-stone-500 hover:text-[#3D5238]"
                          >
                            Buka Maps
                            <ExternalLink size={12} />
                          </a>

                          <span className="text-xs font-semibold text-[#3D5238] text-right">
                            {sourceLabel}
                          </span>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}

            {/* WARNING WITH EXISTING RESULTS */}

            {!loading && error && filteredPlaces.length > 0 && (
              <div className="mt-5 rounded-2xl bg-white border border-stone-200 px-4 py-3 text-sm text-stone-500">
                {error}
              </div>
            )}
          </section>
        </div>
      </div>
    </main>
  );
};

export default ExplorePage;