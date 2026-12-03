import { NextRequest, NextResponse } from 'next/server';

export const maxDuration = 60;
export const dynamic = 'force-dynamic';

/* =========================================================
   GROQ CONFIG
========================================================= */

const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions';

/*
 * Browser search hanya didukung model openai/gpt-oss-*.
 * Kalau hasil kurang akurat, coba: GROQ_MODEL=openai/gpt-oss-120b
 */
const GROQ_MODEL = process.env.GROQ_MODEL || 'openai/gpt-oss-20b';

/* Harus LEBIH KECIL dari timeout di frontend (65 detik). */
const GROQ_TIMEOUT_MS = 55_000;
const CACHE_TTL_MS = 10 * 60 * 1000;

/* =========================================================
   TYPES
========================================================= */

type GroqPlace = {
  id: string;
  name: string;
  address: string;
  area: string;
  category: string;
  description: string;
  price: string;
  rating: number | null;
  lat: number | null;
  lng: number | null;
  mapQuery: string;
  mapsUrl: string;
  imageUrl: string;
  tags: string[];
};

type GroqResult = {
  message: string;
  area: string;
  places: GroqPlace[];
};

/* =========================================================
   CACHE
========================================================= */

const resultCache = new Map<
  string,
  { result: GroqResult; timestamp: number }
>();

/* =========================================================
   HELPER
========================================================= */

function asString(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function cleanJsonText(text: string): string {
  return text
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
}

function extractJson(text: string): any | null {
  const cleaned = cleanJsonText(text);

  try {
    return JSON.parse(cleaned);
  } catch {
    /* lanjut ke ekstraksi manual */
  }

  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');

  if (start === -1 || end <= start) {
    return null;
  }

  try {
    return JSON.parse(cleaned.slice(start, end + 1));
  } catch {
    return null;
  }
}

function makePlaceId(name: string, address: string, index: number): string {
  const slug = `${name}-${address}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 100);

  return slug || `place-${index}`;
}

function normalizePlace(place: any, index: number): GroqPlace {
  const name = asString(place?.name);
  const address = asString(place?.address);
  const area = asString(place?.area);
  const category = asString(place?.category) || 'Hidden Gem';

  const description =
    asString(place?.description) || `${name} di Jakarta.`;

  const price = asString(place?.price) || 'Cek harga';

  const rating =
    typeof place?.rating === 'number' &&
    place.rating > 0 &&
    place.rating <= 5
      ? place.rating
      : null;

  const lat = typeof place?.lat === 'number' ? place.lat : null;
  const lng = typeof place?.lng === 'number' ? place.lng : null;

  const mapQuery = [name, address, 'Jakarta'].filter(Boolean).join(', ');

  const mapsUrl =
    lat !== null && lng !== null
      ? `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`
      : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
          mapQuery
        )}`;

  const tags = Array.isArray(place?.tags)
    ? place.tags
        .filter((tag: unknown) => typeof tag === 'string')
        .map((tag: string) => tag.trim())
        .filter(Boolean)
        .slice(0, 6)
    : [];

  return {
    id: asString(place?.id) || makePlaceId(name, address, index),
    name,
    address,
    area,
    category,
    description,
    price,
    rating,
    lat,
    lng,
    mapQuery,
    mapsUrl,
    imageUrl: '',
    tags,
  };
}

const SYSTEM_PROMPT = `
Kamu adalah LOKA AI, mesin pencarian tempat untuk aplikasi Loka (tempat di Jakarta).

Gunakan browser search untuk mencari tempat NYATA yang diminta pengguna.
Lakukan paling banyak 2-3 pencarian supaya cepat.

Keyword berasal LANGSUNG dari pengguna. Jangan diganti dengan keyword lain.
- "Kwitang"         -> cari "Kwitang Jakarta"
- "ramen di Blok M" -> cari "ramen Blok M Jakarta"
- "Tebet Eco Park"  -> cari "Tebet Eco Park Jakarta"

Jika pengguna mengetik nama area/kawasan (mis. "Kwitang", "Blok M"),
kembalikan tempat-tempat populer yang benar-benar ada di kawasan itu.

ATURAN DATA:
- Hanya tempat yang benar-benar ditemukan di hasil web.
- JANGAN mengarang nama, alamat, koordinat, rating, atau harga.
- lat / lng: angka jika ditemukan dan dapat diverifikasi, jika tidak null.
- rating: angka 1-5 jika ditemukan, jika tidak null.
- price: jika tidak ditemukan isi "Cek harga".
- area: salah satu dari "Jakarta Selatan", "Jakarta Pusat", "Jakarta Barat",
  "Jakarta Utara", "Jakarta Timur", atau "" jika tidak diketahui.
- category: salah satu dari "Kuliner", "Cafe", "Hidden Gem", "Tempat Foto",
  "Taman", "Museum", "Belanja", "Hiburan".
- description: 1 kalimat singkat.
- Maksimal 8 tempat, hanya di Jakarta kecuali pengguna meminta lain.
- Jika tidak ada yang cocok, kembalikan "places": [].

FORMAT KELUARAN:
JSON VALID SAJA. Tanpa markdown, tanpa code fence, tanpa teks lain.

{
  "message": "Jawaban singkat dan natural untuk pengguna dalam bahasa Indonesia.",
  "area": "Jakarta Selatan",
  "places": [
    {
      "name": "Nama tempat",
      "address": "Alamat yang ditemukan",
      "area": "Jakarta Selatan",
      "category": "Kuliner",
      "description": "Deskripsi singkat",
      "price": "Cek harga",
      "rating": null,
      "lat": null,
      "lng": null,
      "tags": ["tag1", "tag2"]
    }
  ]
}
`;

export async function GET() {
  const groqApiKey = process.env.GROQ_API_KEY;
  return NextResponse.json({
    success: true,
    status: 'Backend Loka aktif (Next.js Route Handler)',
    model: GROQ_MODEL,
    groqConfigured: Boolean(groqApiKey),
    browserSearch: true,
  });
}

export async function POST(req: NextRequest) {
  const GROQ_API_KEY = process.env.GROQ_API_KEY;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), GROQ_TIMEOUT_MS);

  const onClientAbort = () => controller.abort();
  req.signal.addEventListener('abort', onClientAbort, { once: true });

  try {
    if (!GROQ_API_KEY) {
      return NextResponse.json(
        {
          success: false,
          error: 'GROQ_API_KEY belum ditemukan di environment variables.',
        },
        { status: 500 }
      );
    }

    const body = await req.json().catch(() => ({}));

    const query = asString(body?.query) || asString(body?.message);
    const area = asString(body?.area);
    const category = asString(body?.category);

    if (!query) {
      return NextResponse.json(
        {
          success: false,
          error: 'Query tidak boleh kosong',
        },
        { status: 400 }
      );
    }

    const cacheKey = `${query.toLowerCase()}|${area}|${category}`;
    const cached = resultCache.get(cacheKey);

    if (cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
      return NextResponse.json({
        success: true,
        cached: true,
        answer: JSON.stringify(cached.result),
        message: cached.result.message,
        area: cached.result.area,
        places: cached.result.places,
      });
    }

    const userPrompt = [
      `Pengguna mencari: "${query}"`,
      area ? `Batasi ke wilayah: ${area}` : '',
      category ? `Kategori yang dipilih: ${category}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    const response = await fetch(GROQ_URL, {
      method: 'POST',
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${GROQ_API_KEY}`,
        Accept: 'application/json',
      },
      body: JSON.stringify({
        model: GROQ_MODEL,
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user', content: userPrompt },
        ],
        tool_choice: 'required',
        tools: [{ type: 'browser_search' }],
        reasoning_effort: 'low',
        temperature: 0.2,
        max_completion_tokens: 4000,
        stream: false,
      }),
    });

    const rawText = await response.text();

    let data: any;

    try {
      data = JSON.parse(rawText);
    } catch {
      return NextResponse.json(
        {
          success: false,
          error: 'Response Groq bukan JSON yang valid.',
        },
        { status: 502 }
      );
    }

    if (!response.ok) {
      const groqMessage = data?.error?.message || 'Groq API error';

      return NextResponse.json(
        {
          success: false,
          status: response.status,
          error:
            response.status === 429
              ? `Kuota/limit Groq tercapai. Coba lagi sebentar lagi. (${groqMessage})`
              : groqMessage,
        },
        { status: response.status }
      );
    }

    const answer: string = data?.choices?.[0]?.message?.content || '';

    if (!answer.trim()) {
      return NextResponse.json(
        {
          success: false,
          error: 'Groq tidak memberikan jawaban.',
        },
        { status: 502 }
      );
    }

    const parsed = extractJson(answer);

    if (!parsed || typeof parsed !== 'object') {
      return NextResponse.json(
        {
          success: false,
          error:
            'Groq sudah mencari di web, tetapi format hasilnya tidak valid. Coba lagi.',
        },
        { status: 502 }
      );
    }

    const places: GroqPlace[] = Array.isArray(parsed.places)
      ? parsed.places
          .map((place: any, index: number) => normalizePlace(place, index))
          .filter((place: GroqPlace) => Boolean(place.name))
          .slice(0, 8)
      : [];

    const result: GroqResult = {
      message:
        asString(parsed.message) ||
        'Berikut tempat yang ditemukan untuk pencarianmu.',
      area: asString(parsed.area),
      places,
    };

    if (places.length > 0) {
      resultCache.set(cacheKey, { result, timestamp: Date.now() });
    }

    return NextResponse.json({
      success: true,
      answer: JSON.stringify(result),
      message: result.message,
      area: result.area,
      places,
    });
  } catch (error: any) {
    if (error?.name === 'AbortError') {
      return NextResponse.json(
        {
          success: false,
          error:
            'Groq terlalu lama merespons. Coba lagi atau persingkat keyword.',
        },
        { status: 504 }
      );
    }

    return NextResponse.json(
      {
        success: false,
        error: error?.message || 'Gagal menghubungi Loka AI.',
      },
      { status: 500 }
    );
  } finally {
    clearTimeout(timeoutId);
    req.signal.removeEventListener('abort', onClientAbort);
  }
}
