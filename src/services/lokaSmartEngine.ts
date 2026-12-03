import { CategoryType, District, Place, TransitStation } from '../types';
import {
  calculateHaversineDistance,
  findNearestTransit,
  JAKARTA_TRANSIT_STATIONS,
  NearestTransitInfo,
  POPULAR_TRANSIT_ROUTES,
  TRANSIT_SYSTEMS_INFO,
} from '../data/transitData';
import {
  getCachedLokaSmartConfig,
  LokaIntent,
  LokaSmartConfig,
  TransportMode,
} from './lokaSmartConfig';

export interface ParsedTravelQuery {
  rawQuery: string;
  normalizedQuery: string;
  intent: LokaIntent;
  budget: number | null;
  budgetConstraint: 'max' | 'approx' | 'free' | 'low' | 'high' | null;
  area: District | 'Jakarta' | null;
  neighborhoodKeywords: string[];
  categories: CategoryType[];
  preferences: string[];
  transport: TransportMode | null;
  visitor_type: 'first_time_visitor' | 'returning_or_local';
  referencedPlaces: Place[];
  anchorPlace: Place | null;
  durationDaysOrHours: { hours: number; label: string } | null;
  requestedInfoField: 'openingHours' | 'price' | 'address' | 'facilities' | 'contact' | 'all' | null;
  matchedKeywords: string[];
}

export interface ConversationContext {
  area: District | 'Jakarta' | null;
  categories: CategoryType[];
  preferences: string[];
  budget: number | null;
  budgetConstraint: 'max' | 'approx' | 'free' | 'low' | 'high' | null;
  transport: TransportMode | null;
  visitor_type: 'first_time_visitor' | 'returning_or_local';
  lastAnchorPlaceId: string | null;
  lastRecommendedPlaceIds: string[];
  lastIntent: LokaIntent | null;
  turnCount: number;
}

export interface ScoredPlace {
  place: Place;
  score: number;
  breakdown: {
    categoryMatch: number;
    preferenceMatch: number;
    budgetMatch: number;
    locationMatch: number;
    transportMatch: number;
    keywordMatch: number;
    popularityBonus: number;
  };
  estimatedCost: {
    min: number;
    max: number;
    average: number;
    label: string;
  };
  nearestTransit: NearestTransitInfo;
  nearestRequestedTransit: NearestTransitInfo | null;
  distanceFromAnchorKm?: number;
}

export interface SmartItineraryStop {
  time: string;
  place: Place;
  activity: string;
  tips: string;
  estimatedDestinationCost: number;
  estimatedTransitCost: number;
  transitNote: string;
  durationMinutes: number;
  distanceFromPrevKm?: number;
}

export interface SmartItinerarySummary {
  title: string;
  areaLabel: string;
  totalBudget: number | null;
  estimatedDestinationCost: number;
  estimatedTransitCost: number;
  estimatedTotalCost: number;
  remainingBudget: number | null;
  totalDurationLabel: string;
  stops: SmartItineraryStop[];
}

export interface SmartComparisonSummary {
  placeA: Place;
  placeB: Place;
  distanceBetweenKm: number;
  transitA: NearestTransitInfo;
  transitB: NearestTransitInfo;
  costA: { min: number; max: number; average: number; label: string };
  costB: { min: number; max: number; average: number; label: string };
  recommendationNote: string;
}

export interface LokaSmartResponse {
  message: string;
  parsedQuery: ParsedTravelQuery;
  matchedPlaces: Place[];
  scoredPlaces?: ScoredPlace[];
  itineraryPlan?: {
    time: string;
    place: Place;
    activity: string;
    tips: string;
  }[];
  itinerarySummary?: SmartItinerarySummary;
  comparisonSummary?: SmartComparisonSummary;
  followUpSuggestions?: string[];
  updatedContext: ConversationContext;
}

export function createInitialConversationContext(): ConversationContext {
  return {
    area: null,
    categories: [],
    preferences: [],
    budget: null,
    budgetConstraint: null,
    transport: null,
    visitor_type: 'returning_or_local',
    lastAnchorPlaceId: null,
    lastRecommendedPlaceIds: [],
    lastIntent: null,
    turnCount: 0,
  };
}

// ---------- Text Normalization, Tokenization & Fuzzy Matching ----------

const COLLOQUIAL_REPLACEMENTS: Record<string, string> = {
  yg: 'yang',
  dgn: 'dengan',
  dg: 'dengan',
  dket: 'dekat',
  dkt: 'dekat',
  brp: 'berapa',
  bgs: 'bagus',
  bgt: 'banget',
  skrg: 'sekarang',
  sm: 'sama',
  ato: 'atau',
  krn: 'karena',
  utk: 'untuk',
  bwt: 'buat',
  blm: 'belum',
  udh: 'sudah',
  sdh: 'sudah',
  gmn: 'gimana',
  gimana: 'bagaimana',
  bandingin: 'bandingkan',
  dibanding: 'bandingkan',
  perbedaan: 'bandingkan',
  mending: 'lebih bagus',
  rekom: 'rekomendasi',
  rekomen: 'rekomendasi',
  tempatnya: 'tempat',
  disini: 'di sini',
  disana: 'di sana',
};

export function normalizeText(input: string): string {
  const cleaned = input
    .toLowerCase()
    .replace(/['"`]/g, '')
    .replace(/[^a-z0-9\s.,-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  const words = cleaned.split(' ').map((w) => COLLOQUIAL_REPLACEMENTS[w] || w);
  return words.join(' ').trim();
}

export function tokenizeText(normalized: string): {
  unigrams: string[];
  ngrams: string[];
} {
  const unigrams = normalized
    .replace(/[.,]/g, ' ')
    .split(/\s+/)
    .map((t) => t.trim())
    .filter(Boolean);

  const ngrams: string[] = [...unigrams];
  for (let i = 0; i < unigrams.length - 1; i++) {
    ngrams.push(`${unigrams[i]} ${unigrams[i + 1]}`);
    if (i < unigrams.length - 2) {
      ngrams.push(`${unigrams[i]} ${unigrams[i + 1]} ${unigrams[i + 2]}`);
    }
  }

  return { unigrams, ngrams };
}

function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (a.length === 0) return b.length;
  if (b.length === 0) return a.length;

  const matrix: number[][] = Array.from({ length: a.length + 1 }, () =>
    new Array(b.length + 1).fill(0)
  );

  for (let i = 0; i <= a.length; i++) matrix[i][0] = i;
  for (let j = 0; j <= b.length; j++) matrix[0][j] = j;

  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      matrix[i][j] = Math.min(
        matrix[i - 1][j] + 1,
        matrix[i][j - 1] + 1,
        matrix[i - 1][j - 1] + cost
      );
    }
  }
  return matrix[a.length][b.length];
}

function fuzzyIncludesToken(unigrams: string[], target: string): boolean {
  if (target.length < 4) return false;
  const maxDist = target.length >= 7 ? 2 : 1;
  return unigrams.some((token) => {
    if (Math.abs(token.length - target.length) > maxDist) return false;
    return levenshtein(token, target) <= maxDist;
  });
}

function containsPhraseOrFuzzy(
  normalized: string,
  unigrams: string[],
  phrase: string,
  allowFuzzy = true
): boolean {
  const p = phrase.toLowerCase().trim();
  if (!p) return false;

  if (p.includes(' ')) {
    return normalized.includes(p);
  }

  // Exact word boundary match (handles trailing punctuation like "Jaksel." or "Cafe.")
  const wordRegex = new RegExp(
    `(^|[\\s.,-])${p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([\\s.,-]|$)`,
    'i'
  );
  if (wordRegex.test(normalized)) return true;

  if (!allowFuzzy) return false;

  // Substring match for longer Indonesian root words (e.g. "ngopi" inside "ngopinya")
  if (p.length >= 4 && unigrams.some((u) => u.includes(p))) return true;

  // Fuzzy match for minor typos (e.g. "aestetic", "jaksl", "monass")
  return fuzzyIncludesToken(unigrams, p);
}

// ---------- Budget Extraction (Indonesian Currency Expressions) ----------

export function extractBudget(normalized: string): {
  budget: number | null;
  budgetConstraint: ParsedTravelQuery['budgetConstraint'];
} {
  // Check explicit free indicators
  if (/\b(gratis|free|tanpa biaya|nol rupiah|0 rupiah|rp\s*0)\b/i.test(normalized)) {
    return { budget: 0, budgetConstraint: 'free' };
  }

  // Check approximate indicator like "50 ribuan" / "100rban"
  const approxMatch = normalized.match(/(\d+(?:[.,]\d+)?)\s*(?:ribuan|rban)\b/i);
  if (approxMatch) {
    const val = parseFloat(approxMatch[1].replace(',', '.')) * 1000;
    if (!Number.isNaN(val)) {
      return { budget: Math.round(val), budgetConstraint: 'approx' };
    }
  }

  // Match "100 ribu", "100rb", "100 rb", "100k", "1.5 juta", "1jt"
  const unitMatch = normalized.match(/(\d+(?:[.,]\d+)?)\s*(ribu|rb|k|juta|jt)\b/i);
  if (unitMatch) {
    const rawNum = parseFloat(unitMatch[1].replace(',', '.'));
    const unit = unitMatch[2].toLowerCase();
    if (!Number.isNaN(rawNum)) {
      const multiplier = unit === 'juta' || unit === 'jt' ? 1000000 : 1000;
      const amount = Math.round(rawNum * multiplier);
      const isApprox = /\b(sekitar|kira-kira|kurang lebih)\b/.test(normalized);
      return {
        budget: amount,
        budgetConstraint: isApprox ? 'approx' : 'max',
      };
    }
  }

  // Match "Rp 100.000", "Rp100000", "rp 50.000"
  const rpMatch = normalized.match(/\brp\s*(\d{1,3}(?:[.,]\d{3})+|\d{4,7})\b/i);
  if (rpMatch) {
    const digitsOnly = rpMatch[1].replace(/[.,]/g, '');
    const amount = parseInt(digitsOnly, 10);
    if (!Number.isNaN(amount)) {
      return { budget: amount, budgetConstraint: 'max' };
    }
  }

  // Match "di bawah 100000" or "budget 50000"
  const plainNumberMatch = normalized.match(
    /\b(?:budget|anggaran|maksimal|max|di bawah|under|modal|uang)\s+(\d{4,7})\b/i
  );
  if (plainNumberMatch) {
    const amount = parseInt(plainNumberMatch[1], 10);
    if (!Number.isNaN(amount)) {
      return { budget: amount, budgetConstraint: 'max' };
    }
  }

  if (/\b(murah|hemat|terjangkau|irit|ekonomis|kaki lima|low budget)\b/i.test(normalized)) {
    return { budget: null, budgetConstraint: 'low' };
  }

  if (/\b(mahal|mewah|premium|sultan|high end)\b/i.test(normalized)) {
    return { budget: null, budgetConstraint: 'high' };
  }

  return { budget: null, budgetConstraint: null };
}

export function estimatePlaceCostRange(place: Place): {
  min: number;
  max: number;
  average: number;
  label: string;
} {
  if (place.priceRange === 'Gratis') {
    const estimateText = place.priceEstimate || 'Gratis';
    const nums = estimateText.match(/\d{1,3}(?:[.,]\d{3})+/g);
    if (!nums || estimateText.toLowerCase().includes('gratis masuk') || estimateText.toLowerCase().startsWith('gratis')) {
      return { min: 0, max: 0, average: 0, label: place.priceEstimate || 'Gratis' };
    }
  }

  if (place.priceEstimate) {
    const lower = place.priceEstimate.toLowerCase();
    if (lower.trim() === 'gratis') {
      return { min: 0, max: 0, average: 0, label: place.priceEstimate };
    }

    const matches = place.priceEstimate.match(/\d{1,3}(?:[.,]\d{3})+/g);
    if (matches && matches.length > 0) {
      const values = matches
        .map((m) => parseInt(m.replace(/[.,]/g, ''), 10))
        .filter((n) => !Number.isNaN(n));
      if (values.length === 1) {
        return {
          min: values[0],
          max: values[0],
          average: values[0],
          label: place.priceEstimate,
        };
      }
      if (values.length >= 2) {
        const min = Math.min(...values);
        const max = Math.max(...values);
        return {
          min,
          max,
          average: Math.round((min + max) / 2),
          label: place.priceEstimate,
        };
      }
    }
  }

  switch (place.priceRange) {
    case 'Gratis':
      return { min: 0, max: 0, average: 0, label: 'Gratis' };
    case 'Rp (< 50rb)':
      return { min: 15000, max: 50000, average: 30000, label: place.priceRange };
    case 'RpRp (50rb - 100rb)':
      return { min: 50000, max: 100000, average: 75000, label: place.priceRange };
    case 'RpRpRp (> 100rb)':
      return { min: 100000, max: 250000, average: 160000, label: place.priceRange };
    default:
      return { min: 0, max: 50000, average: 25000, label: 'Tidak tercantum' };
  }
}

export function formatRupiah(amount: number): string {
  if (amount <= 0) return 'Gratis (Rp 0)';
  return `Rp ${amount.toLocaleString('id-ID')}`;
}

// ---------- Destination Entity Matching ----------

const PLACE_ALIAS_MAP: Record<string, string[]> = {
  'tebet-eco-park': ['tebet eco park', 'eco park tebet', 'tebet park'],
  'm-bloc-space': ['m bloc', 'mbloc', 'm bloc space', 'melawai'],
  'pantjoran-pik': ['pantjoran pik', 'pantjoran', 'pik'],
  'kota-tua-jakarta': ['kota tua', 'fatahillah', 'museum fatahillah', 'kota tua jakarta'],
  'sarinah-skydeck': ['sarinah', 'sarinah skydeck'],
  'pos-bloc-pasar-baru': ['pos bloc', 'posbloc', 'pasar baru'],
  'museum-macan': ['museum macan', 'macan'],
  'urban-forest-cipete': ['urban forest', 'urban forest cipete', 'cipete'],
  'gultik-blok-m': ['gultik', 'gulai tikungan', 'gultik blok m'],
  'hutan-kota-gbk': ['hutan kota', 'hutan kota gbk', 'gbk'],
  'perpustakaan-jakarta-cikini': ['perpustakaan jakarta', 'perpus jakarta', 'tim cikini', 'cikini'],
  'senayan-park-spark': ['senayan park', 'spark', 'senayan'],
  'dialogue-artspace-kemang': ['dialogue', 'dia lo gue', 'dialogue artspace', 'kemang'],
  'taman-mini-indonesia-indah': ['tmii', 'taman mini', 'taman mini indonesia indah'],
  'petak-enam-glodok': ['petak enam', 'petak 6', 'glodok'],
  'filosofi-kopi-melawai': ['filosofi kopi'],
  'monumen-nasional-monas': ['monas', 'monumen nasional'],
  'dufan-ancol': ['dufan', 'dunia fantasi', 'ancol'],
  'ashta-district-8': ['ashta', 'ashta district 8', 'district 8', 'scbd'],
  'pasar-santa': ['pasar santa', 'santa'],
};

export function extractReferencedPlaces(
  normalized: string,
  unigrams: string[],
  availablePlaces: Place[]
): Place[] {
  const matches: { place: Place; position: number; score: number }[] = [];

  for (const place of availablePlaces) {
    const placeNameLower = place.name.toLowerCase();
    const baseName = placeNameLower.split('(')[0].trim();
    const slugFormatted = (place.slug || '').replace(/-/g, ' ').trim();
    const customAliases = place.slug && PLACE_ALIAS_MAP[place.slug] ? PLACE_ALIAS_MAP[place.slug] : [];

    const candidates = Array.from(
      new Set([placeNameLower, baseName, slugFormatted, ...customAliases].filter((c) => c.length >= 3))
    );

    let bestPos = -1;
    let bestScore = 0;

    for (const candidate of candidates) {
      const idx = normalized.indexOf(candidate);
      if (idx !== -1) {
        // Prefer earlier & longer match
        const score = candidate.length * 10;
        if (score > bestScore) {
          bestScore = score;
          bestPos = idx;
        }
      } else if (!candidate.includes(' ') && candidate.length >= 5 && fuzzyIncludesToken(unigrams, candidate)) {
        const score = candidate.length * 5;
        if (score > bestScore) {
          bestScore = score;
          bestPos = 9999;
        }
      }
    }

    if (bestScore > 0) {
      matches.push({ place, position: bestPos, score: bestScore });
    }
  }

  // Sort by order of mention in the user's text (important for comparison "A atau B")
  matches.sort((a, b) => a.position - b.position || b.score - a.score);
  return matches.map((m) => m.place);
}

// ---------- Transit Intelligence ----------

export function findNearestStationByMode(
  lat: number,
  lng: number,
  mode: TransportMode
): NearestTransitInfo | null {
  if (mode === 'walking') {
    return findNearestTransit(lat, lng);
  }

  const matchingStations: TransitStation[] = JAKARTA_TRANSIT_STATIONS.filter(
    (s) => s.type === mode
  );
  if (matchingStations.length === 0) return null;

  let nearest = matchingStations[0];
  let minDistance = calculateHaversineDistance(lat, lng, nearest.lat, nearest.lng);

  for (let i = 1; i < matchingStations.length; i++) {
    const d = calculateHaversineDistance(lat, lng, matchingStations[i].lat, matchingStations[i].lng);
    if (d < minDistance) {
      minDistance = d;
      nearest = matchingStations[i];
    }
  }

  return {
    station: nearest,
    distanceKm: minDistance,
    walkMinutes: Math.max(1, Math.round(minDistance * 12)),
    rideMinutes: Math.max(1, Math.round(minDistance * 3)),
  };
}

// ---------- Query Parsing (Section 1, 2, 3, 6, 7, 8) ----------

export function parseTravelQuery(
  rawQuery: string,
  availablePlaces: Place[],
  context: ConversationContext,
  config: LokaSmartConfig
): ParsedTravelQuery {
  const normalized = normalizeText(rawQuery);
  const { unigrams, ngrams } = tokenizeText(normalized);
  const matchedKeywords: string[] = [];

  // 1. Synonym & Preference extraction
  const preferenceSet = new Set<string>();
  const sortedSynonymKeys = Object.keys(config.synonyms).sort((a, b) => b.length - a.length);
  for (const term of sortedSynonymKeys) {
    if (containsPhraseOrFuzzy(normalized, unigrams, term)) {
      const canonical = config.synonyms[term];
      preferenceSet.add(canonical);
      matchedKeywords.push(term);
    }
  }

  // 2. Category detection (from categoryKeywords + canonical synonyms)
  const categorySet = new Set<CategoryType>();
  for (const [cat, keywords] of Object.entries(config.categoryKeywords) as [CategoryType, string[]][]) {
    for (const kw of keywords) {
      if (containsPhraseOrFuzzy(normalized, unigrams, kw)) {
        categorySet.add(cat);
        matchedKeywords.push(kw);
      }
    }
  }
  if (preferenceSet.has('cafe')) categorySet.add('Cafe');
  if (preferenceSet.has('culinary')) categorySet.add('Kuliner');
  if (preferenceSet.has('family')) categorySet.add('Keluarga');
  if (preferenceSet.has('museum')) categorySet.add('Museum');
  if (preferenceSet.has('photography')) categorySet.add('Tempat Foto');
  if (preferenceSet.has('hidden_gem')) categorySet.add('Hidden Gem');
  if (preferenceSet.has('outdoor')) categorySet.add('Taman');
  if (preferenceSet.has('shopping')) categorySet.add('Belanja');
  if (preferenceSet.has('night')) categorySet.add('Night Spot');

  // 3. Budget detection
  const { budget, budgetConstraint } = extractBudget(normalized);
  if (budgetConstraint === 'low') preferenceSet.add('budget_low');
  if (budgetConstraint === 'free') preferenceSet.add('budget_free');
  if (budgetConstraint === 'high') preferenceSet.add('budget_high');

  // 4. Transportation detection
  let transport: TransportMode | null = null;
  for (const mode of ['MRT', 'KRL', 'TransJakarta', 'LRT', 'walking'] as TransportMode[]) {
    const tags = config.transportationTags[mode] || [];
    if (tags.some((t) => containsPhraseOrFuzzy(normalized, unigrams, t))) {
      transport = mode;
      break;
    }
  }
  if (!transport) {
    if (preferenceSet.has('mrt_access')) transport = 'MRT';
    else if (preferenceSet.has('krl_access')) transport = 'KRL';
    else if (preferenceSet.has('transjakarta_access')) transport = 'TransJakarta';
    else if (preferenceSet.has('lrt_access')) transport = 'LRT';
    else if (preferenceSet.has('walking_access')) transport = 'walking';
  }

  // 5. Referenced places in database
  const referencedPlaces = extractReferencedPlaces(normalized, unigrams, availablePlaces);

  // 6. Area detection (Districts + Neighborhoods)
  let area: District | 'Jakarta' | null = null;
  const neighborhoodKeywords: string[] = [];
  const GENERIC_ADDRESS_WORDS = new Set([
    'baru',
    'lama',
    'raya',
    'kota',
    'taman',
    'pasar',
    'indah',
    'besar',
    'kecil',
    'timur',
    'barat',
    'utara',
    'selatan',
    'pusat',
    'jalan',
    'gedung',
    'jakarta',
  ]);

  for (const [district, aliases] of Object.entries(config.areaAliases) as [District, string[]][]) {
    for (const alias of aliases) {
      if (containsPhraseOrFuzzy(normalized, unigrams, alias, false)) {
        area = district;
        neighborhoodKeywords.push(alias);
        matchedKeywords.push(alias);
      }
    }
    if (area) break;
  }

  // Also check dynamic neighborhood tokens from places' addresses if no district matched yet
  if (!area) {
    for (const p of availablePlaces) {
      const addrTokens = p.address
        .toLowerCase()
        .split(/[,./]+/)
        .map((s) => s.trim())
        .filter(
          (s) =>
            s.length >= 5 &&
            !s.startsWith('jl') &&
            !s.startsWith('rt') &&
            !s.startsWith('no') &&
            !GENERIC_ADDRESS_WORDS.has(s) &&
            !/^\d+$/.test(s)
        );
      for (const token of addrTokens) {
        const escaped = token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        if (new RegExp(`(^|\\s)${escaped}(\\s|$)`, 'i').test(normalized) && !token.includes('jakarta')) {
          area = p.district;
          neighborhoodKeywords.push(token);
          break;
        }
      }
      if (area) break;
    }
  }

  if (!area && /\bjakarta\b/i.test(normalized)) {
    area = 'Jakarta';
  }

  // 7. Visitor Type (Newcomer Mode)
  const isNewcomerPhrase =
    /\b(pertama kali|baru pertama|first time|pemula|wisatawan baru|pendatang baru|belum pernah ke jakarta|baru di jakarta|wajib dikunjungi)\b/i.test(
      normalized
    );
  const visitor_type: ParsedTravelQuery['visitor_type'] =
    isNewcomerPhrase || (context.visitor_type === 'first_time_visitor' && context.turnCount > 0)
      ? 'first_time_visitor'
      : 'returning_or_local';

  // 8. Duration extraction (for itinerary)
  let durationDaysOrHours: ParsedTravelQuery['durationDaysOrHours'] = null;
  const dayMatch = normalized.match(/(\d+)\s*hari/);
  const hourMatch = normalized.match(/(\d+)\s*jam/);
  if (dayMatch) {
    const days = Math.min(3, Math.max(1, parseInt(dayMatch[1], 10)));
    durationDaysOrHours = { hours: days * 8, label: `${days} Hari` };
  } else if (hourMatch) {
    const hours = Math.min(12, Math.max(2, parseInt(hourMatch[1], 10)));
    durationDaysOrHours = { hours, label: `${hours} Jam` };
  } else if (/\bseharian|full day\b/.test(normalized)) {
    durationDaysOrHours = { hours: 9, label: '1 Hari Penuh' };
  } else if (/\bsetengah hari|half day\b/.test(normalized)) {
    durationDaysOrHours = { hours: 5, label: 'Setengah Hari' };
  }

  // 9. Requested information field
  let requestedInfoField: ParsedTravelQuery['requestedInfoField'] = null;
  if (/\b(jam berapa|jam buka|buka jam|tutup jam|operasional|jadwal buka)\b/.test(normalized)) {
    requestedInfoField = 'openingHours';
  } else if (/\b(harga|tiket|biaya masuk|bayar berapa|tarif)\b/.test(normalized)) {
    requestedInfoField = 'price';
  } else if (/\b(alamat|dimana|di mana|lokasi|letak)\b/.test(normalized)) {
    requestedInfoField = 'address';
  } else if (/\b(fasilitas|ada wifi|ada parkir|toilet|musholla)\b/.test(normalized)) {
    requestedInfoField = 'facilities';
  } else if (/\b(kontak|telepon|no hp|instagram|ig|website|web)\b/.test(normalized)) {
    requestedInfoField = 'contact';
  }

  // 10. Anchor place (either mentioned in query, or carried from context for follow-ups like "ke tempat ini naik apa?")
  const refersToPreviousPlace = /\b(tempat ini|tempat itu|ke sana|kesana|disana|di sana|keduanya|dua tempat ini|2 tempat ini)\b/.test(
    normalized
  );
  let anchorPlace: Place | null = referencedPlaces[0] || null;
  if (!anchorPlace && refersToPreviousPlace && context.lastAnchorPlaceId) {
    anchorPlace = availablePlaces.find((p) => p.id === context.lastAnchorPlaceId) || null;
  }

  // 11. Intent Classification
  let intent: LokaIntent = 'recommendation';

  const isComparisonQuery =
    /\b(bandingkan|lebih bagus|lebih baik|lebih cocok|pilih mana|mana yang lebih|vs|atau)\b/.test(
      normalized
    ) &&
    (referencedPlaces.length >= 2 ||
      /\b(dua tempat|keduanya|bandingkan)\b/.test(normalized) ||
      (referencedPlaces.length >= 1 && /\batau\b/.test(normalized)));

  const isItineraryQuery = /\b(itinerary|rencana jalan|rencana perjalanan|jadwal jalan|rute seharian|susun perjalanan|trip \d+ hari|buatkan jadwal)\b/.test(
    normalized
  );

  const isTransportationQuery =
    /\b(naik apa|cara ke|transportasi ke|akses ke|rute ke|kendaraan ke|paling enak naik|stasiun terdekat|halte terdekat)\b/.test(
      normalized
    ) ||
    Boolean(transport && (anchorPlace || refersToPreviousPlace) && !/\b(tempat|cafe|nongkrong|makan|rekomendasi|cari)\b/.test(normalized));

  const isNearbyQuery =
    /\b(sekitar|dekat sini|di dekat|yang dekat|terdekat dari|radius|sekeliling)\b/.test(normalized) &&
    Boolean(anchorPlace || referencedPlaces.length > 0);

  const isDestinationInfoQuery =
    Boolean(requestedInfoField && (anchorPlace || refersToPreviousPlace)) ||
    /\b(ceritakan tentang|info tentang|detail tentang)\b/.test(normalized);

  const isAreaExplorationQuery =
    Boolean(area && area !== 'Jakarta') &&
    /\b(apa yang menarik|apa yang bisa dilakukan|ada apa saja|ada apa di|kegiatan di|wisata di|eksplor|explore)\b/.test(
      normalized
    ) &&
    categorySet.size === 0 &&
    preferenceSet.size === 0;

  const isPureNewcomerQuery =
    isNewcomerPhrase &&
    categorySet.size === 0 &&
    preferenceSet.size === 0 &&
    budget === null &&
    !transport &&
    !isItineraryQuery;

  const nonBudgetOrTransportPrefs = Array.from(preferenceSet).filter(
    (p) =>
      ![
        'budget_low',
        'budget_free',
        'budget_high',
        'mrt_access',
        'krl_access',
        'transjakarta_access',
        'lrt_access',
        'walking_access',
      ].includes(p)
  );

  const isBudgetQuery =
    (budget !== null || budgetConstraint === 'low' || budgetConstraint === 'free') &&
    categorySet.size === 0 &&
    nonBudgetOrTransportPrefs.length === 0 &&
    !transport &&
    !isItineraryQuery &&
    !isComparisonQuery;

  // Detect vague query needing follow-up clarification
  const hasAnySignal =
    categorySet.size > 0 ||
    preferenceSet.size > 0 ||
    budget !== null ||
    budgetConstraint !== null ||
    transport !== null ||
    referencedPlaces.length > 0 ||
    isItineraryQuery ||
    isComparisonQuery ||
    isTransportationQuery ||
    isNearbyQuery ||
    isDestinationInfoQuery ||
    isAreaExplorationQuery ||
    isNewcomerPhrase;

  const isOpenEndedAreaOnly =
    Boolean(area) &&
    !hasAnySignal &&
    !/\b(rekomendasi|cari|ada apa|menarik|bisa dilakukan|eksplor)\b/.test(normalized);

  const isCompletelyVague = !hasAnySignal && !area;

  if (isComparisonQuery) {
    intent = 'comparison';
  } else if (isItineraryQuery) {
    intent = 'itinerary';
  } else if (isTransportationQuery) {
    intent = 'transportation';
  } else if (isNearbyQuery) {
    intent = 'nearby';
  } else if (isDestinationInfoQuery) {
    intent = 'destination_information';
  } else if (isPureNewcomerQuery) {
    intent = 'newcomer_help';
  } else if (isAreaExplorationQuery) {
    intent = 'area_exploration';
  } else if (isOpenEndedAreaOnly || isCompletelyVague) {
    intent = 'follow_up_clarification';
  } else if (isBudgetQuery) {
    intent = 'budget_recommendation';
  } else {
    intent = 'recommendation';
  }

  // Merge preferences cleanly (removing raw budget/transport tags from aesthetic/vibe preferences when presenting)
  const cleanPreferences = Array.from(preferenceSet).filter(
    (p) => !['mrt_access', 'krl_access', 'transjakarta_access', 'lrt_access', 'walking_access'].includes(p)
  );

  // Ensure unused variable ngrams doesn't cause TS issues while available for future extensibility
  void ngrams;

  return {
    rawQuery,
    normalizedQuery: normalized,
    intent,
    budget,
    budgetConstraint,
    area,
    neighborhoodKeywords: Array.from(new Set(neighborhoodKeywords)),
    categories: Array.from(categorySet),
    preferences: cleanPreferences,
    transport,
    visitor_type,
    referencedPlaces,
    anchorPlace,
    durationDaysOrHours,
    requestedInfoField,
    matchedKeywords: Array.from(new Set(matchedKeywords)),
  };
}

// ---------- Context Merging (Section 11) ----------

function mergeWithContext(
  parsed: ParsedTravelQuery,
  context: ConversationContext
): ParsedTravelQuery {
  // Follow-ups carry forward prior context when user specifies a missing piece (e.g. "Jaksel" -> "Cafe.")
  const isNewTopicReset =
    parsed.intent === 'newcomer_help' ||
    parsed.intent === 'comparison' ||
    parsed.intent === 'destination_information' ||
    parsed.intent === 'nearby';

  if (isNewTopicReset) {
    return parsed;
  }

  const mergedArea =
    parsed.area && parsed.area !== 'Jakarta'
      ? parsed.area
      : parsed.area === 'Jakarta'
      ? 'Jakarta'
      : context.area;

  const mergedCategories =
    parsed.categories.length > 0
      ? parsed.categories
      : parsed.intent === 'follow_up_clarification' ||
        parsed.intent === 'area_exploration' ||
        (parsed.budget === null && parsed.preferences.length === 0 && parsed.transport === null)
      ? []
      : parsed.categories.length === 0 &&
        context.lastIntent === 'follow_up_clarification' &&
        parsed.preferences.length === 0
      ? context.categories
      : [];

  // Inherit context area when user responds with a category/preference/budget after naming an area
  // Example: Turn 1: "Aku mau jalan-jalan di Jaksel." -> Turn 2: "Cafe."
  const effectiveArea =
    parsed.area !== null
      ? parsed.area
      : context.area && (parsed.categories.length > 0 || parsed.preferences.length > 0 || parsed.budget !== null || parsed.transport !== null)
      ? context.area
      : mergedArea;

  // Inherit context budget/transport if user just refined area ("kalau di Jakpus?")
  const isRefiningAreaOnly =
    parsed.area !== null &&
    parsed.categories.length === 0 &&
    parsed.preferences.length === 0 &&
    parsed.budget === null &&
    parsed.intent !== 'area_exploration' &&
    context.turnCount > 0;

  return {
    ...parsed,
    area: effectiveArea,
    categories: isRefiningAreaOnly ? context.categories : parsed.categories.length > 0 ? parsed.categories : mergedCategories,
    preferences: isRefiningAreaOnly && parsed.preferences.length === 0 ? context.preferences : parsed.preferences,
    budget: parsed.budget !== null ? parsed.budget : isRefiningAreaOnly ? context.budget : null,
    budgetConstraint:
      parsed.budgetConstraint !== null
        ? parsed.budgetConstraint
        : isRefiningAreaOnly
        ? context.budgetConstraint
        : null,
    transport: parsed.transport !== null ? parsed.transport : isRefiningAreaOnly ? context.transport : null,
  };
}

// ---------- Smart Destination Scoring (Section 5) ----------

export function scoreDestinations(
  places: Place[],
  query: ParsedTravelQuery,
  config: LokaSmartConfig
): ScoredPlace[] {
  const w = config.scoringWeights;
  const queryWords = query.normalizedQuery
    .split(/\s+/)
    .filter((word) => word.length >= 3 && !['yang', 'dan', 'untuk', 'atau', 'dari', 'dengan', 'buat', 'cari', 'mau', 'aku', 'ada', 'apa', 'saja'].includes(word));

  const scored: ScoredPlace[] = places.map((place) => {
    const placeBlob = `${place.name} ${place.category} ${place.district} ${place.address} ${place.description} ${place.tags.join(' ')} ${place.facilities.join(' ')}`.toLowerCase();
    const estimatedCost = estimatePlaceCostRange(place);
    const nearestTransit = findNearestTransit(place.lat, place.lng);
    const nearestRequestedTransit = query.transport
      ? findNearestStationByMode(place.lat, place.lng, query.transport)
      : null;

    // 1. Category Match (0..1)
    let categoryScoreNorm = 0;
    if (query.categories.length > 0) {
      if (query.categories.includes(place.category)) {
        categoryScoreNorm = 1;
      } else {
        // Check secondary affinity in tags/description
        const hasSecondaryCat = query.categories.some((cat) => {
          const kws = config.categoryKeywords[cat] || [];
          return kws.some((kw) => placeBlob.includes(kw.toLowerCase()));
        });
        if (hasSecondaryCat) categoryScoreNorm = 0.55;
      }
    } else {
      categoryScoreNorm = 0.3; // Neutral baseline when no category constraint specified
    }

    // 2. Preference Match (0..1)
    let prefScoreNorm = 0;
    const activePrefs = query.preferences.filter(
      (p) => !['budget_low', 'budget_free', 'budget_high'].includes(p)
    );
    if (activePrefs.length > 0) {
      let matchedPrefCount = 0;
      for (const pref of activePrefs) {
        if (pref === 'hidden_gem' && place.isHiddenGem) {
          matchedPrefCount += 1;
          continue;
        }
        if (pref === 'trending' && (place.isViral || place.isTrending)) {
          matchedPrefCount += 1;
          continue;
        }
        const prefKws = config.preferenceKeywords[pref] || [pref];
        if (prefKws.some((kw) => placeBlob.includes(kw.toLowerCase()))) {
          matchedPrefCount += 1;
        }
      }
      prefScoreNorm = matchedPrefCount / activePrefs.length;
    } else {
      prefScoreNorm = 0.25;
    }

    // 3. Budget Match (can be negative penalty if over budget!)
    let budgetScoreNorm = 0.3;
    if (query.budgetConstraint === 'free' || query.budget === 0) {
      budgetScoreNorm = estimatedCost.min === 0 ? 1.0 : -1.5;
    } else if (query.budget !== null) {
      if (estimatedCost.max <= query.budget) {
        budgetScoreNorm = 1.0;
      } else if (estimatedCost.min <= query.budget) {
        budgetScoreNorm = 0.65;
      } else {
        // Exceeds user's budget -> strong penalty
        budgetScoreNorm = -1.8;
      }
    } else if (query.budgetConstraint === 'low') {
      if (place.priceRange === 'Gratis' || place.priceRange === 'Rp (< 50rb)' || estimatedCost.min <= 45000) {
        budgetScoreNorm = 1.0;
      } else if (place.priceRange === 'RpRp (50rb - 100rb)') {
        budgetScoreNorm = 0.2;
      } else {
        budgetScoreNorm = -1.2;
      }
    } else if (query.budgetConstraint === 'high') {
      budgetScoreNorm =
        place.priceRange === 'RpRpRp (> 100rb)' || place.priceRange === 'RpRp (50rb - 100rb)'
          ? 1.0
          : 0.2;
    }

    // 4. Location Match (0..1)
    let locationScoreNorm = 0.2;
    if (query.area && query.area !== 'Jakarta') {
      if (place.district === query.area) {
        locationScoreNorm = 1.0;
        if (query.neighborhoodKeywords.some((nk) => placeBlob.includes(nk))) {
          locationScoreNorm = 1.2;
        }
      } else {
        locationScoreNorm = -0.8; // Penalize other districts when user requested a specific district
      }
    }

    // 5. Transport Match (0..1)
    let transportScoreNorm = 0;
    if (query.transport && nearestRequestedTransit) {
      const dist = nearestRequestedTransit.distanceKm;
      const modeTagMentioned = (config.transportationTags[query.transport] || []).some((t) =>
        placeBlob.includes(t.toLowerCase())
      );
      if (dist <= 1.2 || modeTagMentioned) {
        transportScoreNorm = 1.0;
      } else if (dist <= 2.5) {
        transportScoreNorm = 0.6;
      } else if (dist <= 4.5) {
        transportScoreNorm = 0.2;
      } else {
        transportScoreNorm = -0.8; // Far from requested transit mode
      }
    } else if (nearestTransit.distanceKm <= 1.5) {
      transportScoreNorm = 0.4;
    }

    // 6. Keyword Match (0..1)
    let keywordScoreNorm = 0;
    if (queryWords.length > 0) {
      const matchedTokens = queryWords.filter((word) => placeBlob.includes(word));
      keywordScoreNorm = matchedTokens.length / queryWords.length;
    }

    // 7. Popularity & Newcomer Affinity (0..1)
    let popularityNorm = ((place.popularityScore || 80) / 100) * 0.6 + (place.rating / 5) * 0.4;
    if (query.visitor_type === 'first_time_visitor') {
      // Boost iconic landmarks, high review count, and easy transit access
      const isIconic = place.reviewCount >= 400 || place.tags.some((t) => t.toLowerCase().includes('ikon'));
      const easyTransit = nearestTransit.distanceKm <= 2.0;
      popularityNorm += (isIconic ? 0.5 : 0) + (easyTransit ? 0.35 : 0);
    }

    const breakdown = {
      categoryMatch: Math.round(categoryScoreNorm * w.categoryMatch * 10) / 10,
      preferenceMatch: Math.round(prefScoreNorm * w.preferenceMatch * 10) / 10,
      budgetMatch: Math.round(budgetScoreNorm * w.budgetMatch * 10) / 10,
      locationMatch: Math.round(locationScoreNorm * w.locationMatch * 10) / 10,
      transportMatch: Math.round(transportScoreNorm * w.transportMatch * 10) / 10,
      keywordMatch: Math.round(keywordScoreNorm * w.keywordMatch * 10) / 10,
      popularityBonus: Math.round(popularityNorm * w.popularityBonus * 10) / 10,
    };

    const totalScore =
      breakdown.categoryMatch +
      breakdown.preferenceMatch +
      breakdown.budgetMatch +
      breakdown.locationMatch +
      breakdown.transportMatch +
      breakdown.keywordMatch +
      breakdown.popularityBonus;

    return {
      place,
      score: Math.round(totalScore * 10) / 10,
      breakdown,
      estimatedCost,
      nearestTransit,
      nearestRequestedTransit,
    };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored;
}

// ---------- Deterministic Natural Response Template Picker ----------

function pickTemplate(templates: string[], seedInput: string): string {
  if (!templates || templates.length === 0) return '';
  let hash = 0;
  for (let i = 0; i < seedInput.length; i++) {
    hash = (hash * 31 + seedInput.charCodeAt(i)) >>> 0;
  }
  return templates[hash % templates.length];
}

// ---------- Algorithmic Itinerary Generator (Section 9) ----------

function parseOpeningStartHour(openingHours?: string): number {
  if (!openingHours) return 9;
  const match = openingHours.match(/(\d{1,2})[:.](\d{2})/);
  if (!match) return 9;
  return parseInt(match[1], 10);
}

function estimateVisitMinutes(category: CategoryType): number {
  switch (category) {
    case 'Museum':
    case 'Hiburan':
    case 'Keluarga':
      return 120;
    case 'Taman':
    case 'Belanja':
    case 'Tempat Foto':
      return 90;
    case 'Cafe':
    case 'Hidden Gem':
      return 75;
    case 'Kuliner':
    case 'Night Spot':
    default:
      return 60;
  }
}

function formatHourMinute(totalMinutes: number): string {
  const normalized = totalMinutes % (24 * 60);
  const h = Math.floor(normalized / 60);
  const m = normalized % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')} WIB`;
}

function generateSmartItinerary(
  places: Place[],
  query: ParsedTravelQuery,
  config: LokaSmartConfig
): SmartItinerarySummary | null {
  if (places.length === 0) return null;

  // Score candidates first
  const scored = scoreDestinations(places, query, config);

  // Filter strictly by area if specific district requested
  let pool =
    query.area && query.area !== 'Jakarta'
      ? scored.filter((s) => s.place.district === query.area)
      : scored;

  if (pool.length === 0) pool = scored;

  // Filter out places wildly over budget
  if (query.budget !== null) {
    const withinBudget = pool.filter((s) => s.estimatedCost.min <= query.budget!);
    if (withinBudget.length > 0) pool = withinBudget;
  }

  // Decide max stops from requested duration
  const targetHours = query.durationDaysOrHours?.hours || 8;
  const maxStops = targetHours <= 5 ? 3 : targetHours >= 12 ? 5 : 4;

  // Select diverse top candidates respecting combined budget
  const chosen: ScoredPlace[] = [];
  let runningCost = 0;
  const budgetCap = query.budget;
  const estimatedTransitPerHop = 7000; // Realistic average KRL/TJ/MRT hop in Jakarta

  for (const candidate of pool) {
    if (chosen.length >= maxStops) break;

    const itemCost = candidate.estimatedCost.min;
    const transitReserve = chosen.length * estimatedTransitPerHop;
    if (budgetCap !== null && runningCost + itemCost + transitReserve > budgetCap) {
      // Try finding cheaper/free spots so total cost fits budget
      continue;
    }

    // Encourage variety if enough options exist
    const sameCategoryCount = chosen.filter((c) => c.place.category === candidate.place.category).length;
    if (sameCategoryCount >= 2 && pool.length > maxStops + 1) continue;

    chosen.push(candidate);
    runningCost += itemCost;
  }

  // Fallback: if strict budget left fewer than 2 spots, include cheapest/free spots from pool
  if (chosen.length < 2) {
    const cheapestPool = [...pool].sort((a, b) => a.estimatedCost.min - b.estimatedCost.min);
    for (const c of cheapestPool) {
      if (chosen.length >= Math.min(3, cheapestPool.length)) break;
      if (!chosen.some((x) => x.place.id === c.place.id)) {
        chosen.push(c);
      }
    }
  }

  if (chosen.length === 0) return null;

  // Order stops: start with earliest opening morning spot (or highest scored morning-compatible spot),
  // then greedily pick nearest neighbor to avoid geographic backtracking!
  // Night spots (opening >= 16:00) are placed at the end.
  const daytimePool = chosen.filter((c) => parseOpeningStartHour(c.place.openingHours) < 16);
  const eveningPool = chosen.filter((c) => parseOpeningStartHour(c.place.openingHours) >= 16);

  const ordered: { item: ScoredPlace; distanceFromPrevKm?: number }[] = [];
  const remaining = [...daytimePool];

  if (remaining.length > 0) {
    // Pick best morning starter (earliest opening + outdoor/museum/cafe friendly)
    remaining.sort((a, b) => {
      const startA = parseOpeningStartHour(a.place.openingHours);
      const startB = parseOpeningStartHour(b.place.openingHours);
      return startA - startB || b.score - a.score;
    });
    const first = remaining.shift()!;
    ordered.push({ item: first });

    while (remaining.length > 0) {
      const prev = ordered[ordered.length - 1].item.place;
      let nearestIdx = 0;
      let minDist = calculateHaversineDistance(
        prev.lat,
        prev.lng,
        remaining[0].place.lat,
        remaining[0].place.lng
      );
      for (let i = 1; i < remaining.length; i++) {
        const d = calculateHaversineDistance(
          prev.lat,
          prev.lng,
          remaining[i].place.lat,
          remaining[i].place.lng
        );
        if (d < minDist) {
          minDist = d;
          nearestIdx = i;
        }
      }
      const next = remaining.splice(nearestIdx, 1)[0];
      ordered.push({ item: next, distanceFromPrevKm: minDist });
    }
  }

  for (const ev of eveningPool) {
    const prev = ordered.length > 0 ? ordered[ordered.length - 1].item.place : null;
    const dist = prev ? calculateHaversineDistance(prev.lat, prev.lng, ev.place.lat, ev.place.lng) : undefined;
    ordered.push({ item: ev, distanceFromPrevKm: dist });
  }

  // Build schedule respecting opening hours and travel buffers
  let currentMinutes = Math.max(8 * 60 + 30, parseOpeningStartHour(ordered[0].item.place.openingHours) * 60);
  let totalDestCost = 0;
  let totalTransitCost = 0;
  let totalMinutesSpent = 0;

  const stops: SmartItineraryStop[] = ordered.map((entry, idx) => {
    const { item, distanceFromPrevKm } = entry;
    const p = item.place;
    const openHour = parseOpeningStartHour(p.openingHours);

    if (currentMinutes < openHour * 60) {
      currentMinutes = openHour * 60;
    }

    const durationMinutes = estimateVisitMinutes(p.category);
    const timeLabel = formatHourMinute(currentMinutes);

    let act = `Eksplorasi ${p.name}`;
    if (p.category === 'Kuliner') act = `Santap kuliner di ${p.name}`;
    else if (p.category === 'Cafe') act = `Ngopi santai & rehat sejenak di ${p.name}`;
    else if (p.category === 'Taman') act = `Jalan santai & menikmati ruang hijau di ${p.name}`;
    else if (p.category === 'Museum') act = `Kunjungan seni & sejarah di ${p.name}`;
    else if (p.category === 'Tempat Foto') act = `Hunting foto & menikmati pemandangan di ${p.name}`;

    const destCost = item.estimatedCost.min > 0 ? item.estimatedCost.min : 0;
    const transitCost = idx === 0 ? 0 : item.nearestTransit.distanceKm <= 2.5 ? 5000 : 12000;
    totalDestCost += destCost;
    totalTransitCost += transitCost;

    const transitNote =
      idx === 0
        ? `Akses terdekat: ${item.nearestTransit.station.name} (${item.nearestTransit.station.type}, ${item.nearestTransit.distanceKm} km)`
        : `Sekitar ${distanceFromPrevKm ?? '?'} km dari titik sebelumnya • Dekat ${item.nearestTransit.station.name} (${item.nearestTransit.station.type})`;

    const travelBuffer = distanceFromPrevKm ? Math.min(45, Math.max(15, Math.round(distanceFromPrevKm * 5))) : 25;
    currentMinutes += durationMinutes + travelBuffer;
    totalMinutesSpent += durationMinutes;

    return {
      time: timeLabel,
      place: p,
      activity: act,
      tips: p.bestTimeToVisit || (p.openingHours ? `Jam buka: ${p.openingHours}` : 'Cek jadwal kunjungan sebelum berangkat.'),
      estimatedDestinationCost: destCost,
      estimatedTransitCost: transitCost,
      transitNote,
      durationMinutes,
      distanceFromPrevKm,
    };
  });

  const totalCost = totalDestCost + totalTransitCost;
  const areaLabel = query.area && query.area !== 'Jakarta' ? query.area : 'Jakarta';

  return {
    title: `Itinerary ${areaLabel} (${query.durationDaysOrHours?.label || '1 Hari'})`,
    areaLabel,
    totalBudget: query.budget,
    estimatedDestinationCost: totalDestCost,
    estimatedTransitCost: totalTransitCost,
    estimatedTotalCost: totalCost,
    remainingBudget: query.budget !== null ? query.budget - totalCost : null,
    totalDurationLabel: `${Math.round((totalMinutesSpent / 60) * 10) / 10} jam aktivitas`,
    stops,
  };
}

// ---------- Handlers per Intent ----------

function handleDestinationInfo(
  query: ParsedTravelQuery,
  context: ConversationContext
): LokaSmartResponse {
  const place = query.anchorPlace;
  if (!place) {
    return {
      message:
        'Tempat mana yang ingin kamu ketahui informasinya? Sebutkan nama tempatnya (contoh: "Monas buka jam berapa?" atau "Alamat Museum MACAN").',
      parsedQuery: query,
      matchedPlaces: [],
      updatedContext: { ...context, lastIntent: 'destination_information', turnCount: context.turnCount + 1 },
    };
  }

  const nearest = findNearestTransit(place.lat, place.lng);
  const parts: string[] = [`Informasi untuk **${place.name}** (${place.district}) berdasarkan data LOKA:`];

  if (query.requestedInfoField === 'openingHours') {
    if (place.openingHours && place.openingHours.trim()) {
      parts.push(`• **Jam Buka**: ${place.openingHours}`);
      if (place.bestTimeToVisit) {
        parts.push(`• **Waktu Terbaik**: ${place.bestTimeToVisit}`);
      }
    } else {
      parts.push(`Maaf, informasi jam buka untuk **${place.name}** belum tersedia di data LOKA.`);
    }
  } else if (query.requestedInfoField === 'price') {
    if (place.priceEstimate || place.priceRange) {
      parts.push(`• **Estimasi Biaya**: ${place.priceEstimate || place.priceRange}`);
    } else {
      parts.push(`Maaf, informasi harga atau tiket untuk **${place.name}** belum tersedia di data LOKA.`);
    }
  } else if (query.requestedInfoField === 'address') {
    if (place.address) {
      parts.push(`• **Alamat**: ${place.address}`);
      parts.push(`• **Wilayah**: ${place.district}`);
    } else {
      parts.push(`Maaf, informasi alamat untuk **${place.name}** belum tersedia di data LOKA.`);
    }
  } else if (query.requestedInfoField === 'facilities') {
    if (place.facilities && place.facilities.length > 0) {
      parts.push(`• **Fasilitas Tersedia**: ${place.facilities.join(', ')}`);
    } else {
      parts.push(`Maaf, daftar fasilitas untuk **${place.name}** belum tersedia di data LOKA.`);
    }
  } else if (query.requestedInfoField === 'contact') {
    const contacts: string[] = [];
    if (place.phone) contacts.push(`Telepon: ${place.phone}`);
    if (place.instagram) contacts.push(`Instagram: ${place.instagram}`);
    if (place.website) contacts.push(`Website: ${place.website}`);
    if (contacts.length > 0) {
      parts.push(`• **Kontak & Tautan Resmi**: ${contacts.join(' | ')}`);
    } else {
      parts.push(`Maaf, informasi kontak atau media sosial resmi untuk **${place.name}** belum tersedia di data LOKA.`);
    }
  } else {
    parts.push(`• **Kategori**: ${place.category}`);
    parts.push(`• **Alamat**: ${place.address || 'Belum tersedia di data LOKA'}`);
    parts.push(`• **Jam Buka**: ${place.openingHours || 'Belum tersedia di data LOKA'}`);
    parts.push(`• **Estimasi Biaya**: ${place.priceEstimate || place.priceRange || 'Belum tersedia di data LOKA'}`);
    parts.push(`• **Akses Transit Terdekat**: ${nearest.station.name} (${nearest.station.type}, ~${nearest.distanceKm} km)`);
    if (place.facilities?.length) {
      parts.push(`• **Fasilitas**: ${place.facilities.join(', ')}`);
    }
  }

  return {
    message: parts.join('\n'),
    parsedQuery: query,
    matchedPlaces: [place],
    followUpSuggestions: [
      `Ke ${place.name.split('(')[0].trim()} naik apa?`,
      `Apa yang dekat ${place.name.split('(')[0].trim()}?`,
    ],
    updatedContext: {
      ...context,
      area: place.district,
      lastAnchorPlaceId: place.id,
      lastRecommendedPlaceIds: [place.id],
      lastIntent: 'destination_information',
      turnCount: context.turnCount + 1,
    },
  };
}

function handleTransportation(
  query: ParsedTravelQuery,
  context: ConversationContext
): LokaSmartResponse {
  const place = query.anchorPlace;

  if (!place) {
    // General transit info without a specific destination
    const modeFilter = query.transport;
    const modeInfo = modeFilter
      ? TRANSIT_SYSTEMS_INFO.find((t) => t.type === modeFilter)
      : null;

    if (modeInfo) {
      const msg = [
        `Informasi **${modeInfo.name}** dari modul transportasi LOKA:`,
        `• **Jam Operasional**: ${modeInfo.hours}`,
        `• **Tarif**: ${modeInfo.fare}`,
        `• **Pembayaran**: ${modeInfo.paymentMethods.join(', ')}`,
        `• **Tips**: ${modeInfo.tips[0]}`,
      ].join('\n');
      return {
        message: msg,
        parsedQuery: query,
        matchedPlaces: [],
        updatedContext: {
          ...context,
          transport: query.transport,
          lastIntent: 'transportation',
          turnCount: context.turnCount + 1,
        },
      };
    }

    return {
      message:
        'Tujuan mana yang ingin kamu tuju? Sebutkan nama tempatnya (misalnya "Ke Kota Tua naik apa?" atau "Transportasi ke Tebet Eco Park") agar LOKA Smart dapat mencarikan stasiun atau halte terdekatnya.',
      parsedQuery: query,
      matchedPlaces: [],
      updatedContext: { ...context, lastIntent: 'transportation', turnCount: context.turnCount + 1 },
    };
  }

  const nearestGeneral = findNearestTransit(place.lat, place.lng);
  const nearestMRT = findNearestStationByMode(place.lat, place.lng, 'MRT');
  const nearestKRL = findNearestStationByMode(place.lat, place.lng, 'KRL');
  const nearestTJ = findNearestStationByMode(place.lat, place.lng, 'TransJakarta');

  const lines: string[] = [
    `Menurut data transportasi dan koordinat yang tersedia di LOKA untuk **${place.name}** (${place.district}):`,
  ];

  if (nearestGeneral.distanceKm <= 2.5) {
    lines.push(
      `• **Pilihan Paling Sesuai**: **${nearestGeneral.station.type}** melalui **${nearestGeneral.station.name}** (${nearestGeneral.station.line}), berjarak sekitar **${nearestGeneral.distanceKm} km** (~${nearestGeneral.walkMinutes} menit jalan kaki atau ~${nearestGeneral.rideMinutes} menit kendaraan).`
    );
  } else {
    lines.push(
      `• **Hub Transit Terdekat di Data LOKA**: **${nearestGeneral.station.name}** (${nearestGeneral.station.type}, berjarak **${nearestGeneral.distanceKm} km**). Karena jaraknya lebih dari 2,5 km dari stasiun utama di daftar LOKA, disarankan melanjutkan dengan feeder JakLingko atau transportasi lanjutan menuju ${place.address}.`
    );
  }

  // Add matching popular route from transitData if applicable
  const placeCoreName = place.name.toLowerCase().split('(')[0].trim();
  const matchingRoute = POPULAR_TRANSIT_ROUTES.find((r) => {
    const routeDest = r.to.toLowerCase().split('(')[0].trim();
    return (
      placeCoreName.includes(routeDest) ||
      routeDest.includes(placeCoreName) ||
      (place.slug === 'm-bloc-space' && routeDest.includes('blok m')) ||
      (place.slug === 'kota-tua-jakarta' && routeDest.includes('kota tua'))
    );
  });

  if (matchingRoute) {
    lines.push(
      `• **Rute Referensi LOKA (${matchingRoute.title})**: ${matchingRoute.bestMode} (${matchingRoute.estimatedFare}, estimasi ${matchingRoute.durationMinutes} menit)`
    );
    matchingRoute.steps.forEach((step, idx) => {
      lines.push(`   ${idx + 1}. ${step}`);
    });
  } else {
    if (nearestMRT && nearestMRT.station.id !== nearestGeneral.station.id && nearestMRT.distanceKm <= 4) {
      lines.push(`• **Alternatif MRT**: ${nearestMRT.station.name} (${nearestMRT.distanceKm} km)`);
    }
    if (nearestKRL && nearestKRL.station.id !== nearestGeneral.station.id && nearestKRL.distanceKm <= 4) {
      lines.push(`• **Alternatif KRL**: ${nearestKRL.station.name} (${nearestKRL.distanceKm} km)`);
    }
    if (nearestTJ && nearestTJ.station.id !== nearestGeneral.station.id && nearestTJ.distanceKm <= 4) {
      lines.push(`• **Alternatif TransJakarta**: ${nearestTJ.station.name} (${nearestTJ.distanceKm} km)`);
    }
  }

  const modeMeta = TRANSIT_SYSTEMS_INFO.find((t) => t.type === nearestGeneral.station.type);
  if (modeMeta) {
    lines.push(`• **Info Tarif ${nearestGeneral.station.type}**: ${modeMeta.fare}`);
  }

  if (nearestGeneral.station.tips) {
    lines.push(`• **Catatan Hub**: ${nearestGeneral.station.tips}`);
  }

  return {
    message: lines.join('\n'),
    parsedQuery: query,
    matchedPlaces: [place],
    followUpSuggestions: [
      `${place.name.split('(')[0].trim()} buka jam berapa?`,
      `Apa yang dekat ${place.name.split('(')[0].trim()}?`,
    ],
    updatedContext: {
      ...context,
      area: place.district,
      lastAnchorPlaceId: place.id,
      lastRecommendedPlaceIds: [place.id],
      lastIntent: 'transportation',
      turnCount: context.turnCount + 1,
    },
  };
}

function handleNearby(
  query: ParsedTravelQuery,
  availablePlaces: Place[],
  context: ConversationContext,
  config: LokaSmartConfig
): LokaSmartResponse {
  const anchor = query.anchorPlace;
  if (!anchor) {
    return {
      message:
        'Titik lokasi mana yang ingin kamu cek? Contohnya: "Apa yang dekat Monas?" atau "Ada apa di sekitar Blok M?"',
      parsedQuery: query,
      matchedPlaces: [],
      updatedContext: { ...context, lastIntent: 'nearby', turnCount: context.turnCount + 1 },
    };
  }

  const nearbyCandidates = availablePlaces
    .filter((p) => p.id !== anchor.id)
    .map((p) => ({
      place: p,
      distanceKm: calculateHaversineDistance(anchor.lat, anchor.lng, p.lat, p.lng),
    }))
    .sort((a, b) => a.distanceKm - b.distanceKm)
    .slice(0, 4);

  if (nearbyCandidates.length === 0) {
    return {
      message: `Maaf, belum ada destinasi lain yang tercatat di sekitar **${anchor.name}** pada database LOKA.`,
      parsedQuery: query,
      matchedPlaces: [],
      updatedContext: { ...context, lastIntent: 'nearby', turnCount: context.turnCount + 1 },
    };
  }

  const intro = pickTemplate(config.responseTemplates.nearby, query.rawQuery).replace(
    '{anchorName}',
    anchor.name
  );
  const bullets = nearbyCandidates.map(
    (item) =>
      `• **${item.place.name}** (${item.place.category}, ${item.place.district}) — berjarak sekitar **${item.distanceKm} km** • ${item.place.priceEstimate || item.place.priceRange}`
  );

  return {
    message: `${intro}\n\n${bullets.join('\n')}`,
    parsedQuery: query,
    matchedPlaces: nearbyCandidates.map((c) => c.place),
    updatedContext: {
      ...context,
      area: anchor.district,
      lastAnchorPlaceId: anchor.id,
      lastRecommendedPlaceIds: nearbyCandidates.map((c) => c.place.id),
      lastIntent: 'nearby',
      turnCount: context.turnCount + 1,
    },
  };
}

function handleComparison(
  query: ParsedTravelQuery,
  availablePlaces: Place[],
  context: ConversationContext
): LokaSmartResponse {
  let pair: Place[] = [];

  if (query.referencedPlaces.length >= 2) {
    pair = query.referencedPlaces.slice(0, 2);
  } else if (context.lastRecommendedPlaceIds.length >= 2) {
    pair = context.lastRecommendedPlaceIds
      .slice(0, 2)
      .map((id) => availablePlaces.find((p) => p.id === id))
      .filter((p): p is Place => Boolean(p));
  } else if (query.referencedPlaces.length === 1 && context.lastAnchorPlaceId) {
    const other = availablePlaces.find((p) => p.id === context.lastAnchorPlaceId);
    if (other && other.id !== query.referencedPlaces[0].id) {
      pair = [query.referencedPlaces[0], other];
    }
  }

  if (pair.length < 2) {
    return {
      message:
        'Sebutkan dua nama destinasi dari LOKA yang ingin kamu bandingkan (misalnya: "Lebih bagus Kota Tua atau Senayan?" atau cari rekomendasi tempat terlebih dahulu lalu minta LOKA membandingkannya).',
      parsedQuery: query,
      matchedPlaces: query.referencedPlaces,
      updatedContext: { ...context, lastIntent: 'comparison', turnCount: context.turnCount + 1 },
    };
  }

  const [a, b] = pair;
  const costA = estimatePlaceCostRange(a);
  const costB = estimatePlaceCostRange(b);
  const transitA = findNearestTransit(a.lat, a.lng);
  const transitB = findNearestTransit(b.lat, b.lng);
  const distBetween = calculateHaversineDistance(a.lat, a.lng, b.lat, b.lng);

  // Build data-backed comparison recommendation
  const cheaperPlace = costA.average <= costB.average ? a : b;
  const higherRatedPlace = a.rating >= b.rating ? a : b;
  const closerTransitPlace = transitA.distanceKm <= transitB.distanceKm ? a : b;

  let recNote = '';
  if (costA.average !== costB.average) {
    const otherPlace = cheaperPlace.id === a.id ? b : a;
    recNote = `Kalau kamu lebih mementingkan budget hemat, **${cheaperPlace.name}** lebih ramah di kantong (${cheaperPlace.priceEstimate || cheaperPlace.priceRange}). Sementara **${otherPlace.name}** menawarkan pengalaman ${otherPlace.category.toLowerCase()} dengan ${otherPlace.facilities.slice(0, 2).join(' & ') || 'suasana khasnya'}.`;
  } else if (transitA.distanceKm !== transitB.distanceKm) {
    recNote = `Dari segi biaya keduanya sebanding. Jika kamu mengutamakan akses transportasi umum terdekat, **${closerTransitPlace.name}** lebih dekat ke stasiun/halte (${closerTransitPlace.id === a.id ? transitA.station.name : transitB.station.name}).`;
  } else {
    recNote = `Keduanya berada pada kisaran biaya yang mirip. **${higherRatedPlace.name}** memiliki rating ${higherRatedPlace.rating.toFixed(1)} (${higherRatedPlace.reviewCount} ulasan di LOKA).`;
  }

  const summary: SmartComparisonSummary = {
    placeA: a,
    placeB: b,
    distanceBetweenKm: distBetween,
    transitA,
    transitB,
    costA,
    costB,
    recommendationNote: recNote,
  };

  const lines = [
    `Perbandingan **${a.name}** vs **${b.name}** berdasarkan data real di LOKA:`,
    ``,
    `**1. ${a.name}**`,
    `• Wilayah & Kategori: ${a.district} • ${a.category}`,
    `• Estimasi Biaya: ${a.priceEstimate || a.priceRange || 'Belum tersedia'}`,
    `• Jam Buka: ${a.openingHours || 'Belum tersedia'}`,
    `• Rating LOKA: ${a.rating.toFixed(1)} (${a.reviewCount} ulasan)`,
    `• Transit Terdekat: ${transitA.station.name} (${transitA.station.type}, ${transitA.distanceKm} km)`,
    `• Fasilitas: ${a.facilities.length > 0 ? a.facilities.slice(0, 4).join(', ') : 'Belum tercatat'}`,
    ``,
    `**2. ${b.name}**`,
    `• Wilayah & Kategori: ${b.district} • ${b.category}`,
    `• Estimasi Biaya: ${b.priceEstimate || b.priceRange || 'Belum tersedia'}`,
    `• Jam Buka: ${b.openingHours || 'Belum tersedia'}`,
    `• Rating LOKA: ${b.rating.toFixed(1)} (${b.reviewCount} ulasan)`,
    `• Transit Terdekat: ${transitB.station.name} (${transitB.station.type}, ${transitB.distanceKm} km)`,
    `• Fasilitas: ${b.facilities.length > 0 ? b.facilities.slice(0, 4).join(', ') : 'Belum tercatat'}`,
    ``,
    `Jarak antar keduanya: **${distBetween} km**.`,
    recNote,
  ];

  return {
    message: lines.join('\n'),
    parsedQuery: query,
    matchedPlaces: [a, b],
    comparisonSummary: summary,
    updatedContext: {
      ...context,
      lastRecommendedPlaceIds: [a.id, b.id],
      lastIntent: 'comparison',
      turnCount: context.turnCount + 1,
    },
  };
}

function handleFollowUpClarification(
  query: ParsedTravelQuery,
  context: ConversationContext
): LokaSmartResponse {
  if (query.area && query.area !== 'Jakarta') {
    return {
      message: `Siap, kita fokus di **${query.area}**. Kamu lebih tertarik kuliner, cafe, taman/outdoor, atau tempat foto?`,
      parsedQuery: query,
      matchedPlaces: [],
      followUpSuggestions: [
        `Cafe di ${query.area}`,
        `Kuliner di ${query.area}`,
        `Taman atau tempat foto di ${query.area}`,
      ],
      updatedContext: {
        ...context,
        area: query.area,
        lastIntent: 'follow_up_clarification',
        turnCount: context.turnCount + 1,
      },
    };
  }

  return {
    message: 'Siap! Kamu mau cari tempat di Jakarta berdasarkan **budget**, **area** (misalnya Jaksel/Jakpus), atau **suasana** (cafe, kuliner, taman, museum)?',
    parsedQuery: query,
    matchedPlaces: [],
    followUpSuggestions: [
      'Cafe aesthetic di Jakarta Selatan',
      'Tempat makan murah di bawah 50 ribu',
      'Aku baru pertama kali ke Jakarta',
      'Buat itinerary Jakarta 1 hari budget 150 ribu',
    ],
    updatedContext: {
      ...context,
      lastIntent: 'follow_up_clarification',
      turnCount: context.turnCount + 1,
    },
  };
}

// ---------- Main Engine Entry Point ----------

export function processLokaSmartQuery(
  rawQuery: string,
  availablePlaces: Place[],
  currentContext: ConversationContext = createInitialConversationContext(),
  customConfig?: LokaSmartConfig
): LokaSmartResponse {
  const config = customConfig || getCachedLokaSmartConfig();

  if (!rawQuery.trim()) {
    return {
      message:
        'Halo! Aku **LOKA Smart**, asisten panduan wisatamu di Jakarta. Tanyakan rekomendasi tempat, rute transportasi umum, perbandingan tempat, atau minta dibuatkan itinerary harian.',
      parsedQuery: parseTravelQuery('', availablePlaces, currentContext, config),
      matchedPlaces: [],
      updatedContext: currentContext,
    };
  }

  if (availablePlaces.length === 0) {
    return {
      message:
        'Maaf, data destinasi LOKA sedang dimuat atau belum tersedia di database saat ini. Coba muat ulang beberapa saat lagi.',
      parsedQuery: parseTravelQuery(rawQuery, [], currentContext, config),
      matchedPlaces: [],
      updatedContext: currentContext,
    };
  }

  // 1. Parse raw query into structured travel intent & filters
  const rawParsed = parseTravelQuery(rawQuery, availablePlaces, currentContext, config);

  // 2. Merge with session conversation context
  const query = mergeWithContext(rawParsed, currentContext);

  // 3. Route by detected intent
  if (query.intent === 'follow_up_clarification') {
    return handleFollowUpClarification(query, currentContext);
  }

  if (query.intent === 'destination_information') {
    return handleDestinationInfo(query, currentContext);
  }

  if (query.intent === 'transportation') {
    return handleTransportation(query, currentContext);
  }

  if (query.intent === 'nearby') {
    return handleNearby(query, availablePlaces, currentContext, config);
  }

  if (query.intent === 'comparison') {
    return handleComparison(query, availablePlaces, currentContext);
  }

  if (query.intent === 'itinerary') {
    const summary = generateSmartItinerary(availablePlaces, query, config);
    if (!summary || summary.stops.length === 0) {
      return {
        message: pickTemplate(config.responseTemplates.no_results, query.rawQuery),
        parsedQuery: query,
        matchedPlaces: [],
        updatedContext: { ...currentContext, lastIntent: 'itinerary', turnCount: currentContext.turnCount + 1 },
      };
    }

    const areaText = query.area && query.area !== 'Jakarta' ? ` di **${query.area}**` : ' di **Jakarta**';
    const budgetText = query.budget !== null ? ` dengan budget **${formatRupiah(query.budget)}**` : '';
    const intro = pickTemplate(config.responseTemplates.itinerary, query.rawQuery)
      .replace('{areaText}', areaText)
      .replace('{budgetText}', budgetText);

    const stopLines = summary.stops.map(
      (s, idx) =>
        `**${idx + 1}. ${s.time} — ${s.place.name}** (${s.place.district}, ${s.place.category})\n` +
        `   • Aktivitas: ${s.activity} (~${s.durationMinutes} menit)\n` +
        `   • Estimasi Biaya: ${formatRupiah(s.estimatedDestinationCost)}${s.estimatedTransitCost > 0 ? ` + transport ~${formatRupiah(s.estimatedTransitCost)}` : ''}\n` +
        `   • Rute & Akses: ${s.transitNote}`
    );

    const budgetSummaryLines = [
      `• **Estimasi Biaya Destinasi & Makan**: ${formatRupiah(summary.estimatedDestinationCost)}`,
      `• **Estimasi Transportasi Publik**: ${formatRupiah(summary.estimatedTransitCost)}`,
      `• **Total Perkiraan Pengeluaran**: ${formatRupiah(summary.estimatedTotalCost)}`,
    ];

    if (summary.remainingBudget !== null) {
      budgetSummaryLines.push(
        summary.remainingBudget >= 0
          ? `• **Sisa Budget Perkiraan**: ${formatRupiah(summary.remainingBudget)}`
          : `• **Catatan Budget**: Estimasi melebihi batas sebesar ${formatRupiah(Math.abs(summary.remainingBudget))}.`
      );
    }

    return {
      message: `${intro}\n\n${stopLines.join('\n\n')}\n\n**Ringkasan Anggaran:**\n${budgetSummaryLines.join('\n')}`,
      parsedQuery: query,
      matchedPlaces: summary.stops.map((s) => s.place),
      itineraryPlan: summary.stops.map((s) => ({
        time: s.time,
        place: s.place,
        activity: s.activity,
        tips: s.tips,
      })),
      itinerarySummary: summary,
      updatedContext: {
        ...currentContext,
        area: query.area,
        categories: query.categories,
        preferences: query.preferences,
        budget: query.budget,
        budgetConstraint: query.budgetConstraint,
        transport: query.transport,
        visitor_type: query.visitor_type,
        lastAnchorPlaceId: summary.stops[0]?.place.id || null,
        lastRecommendedPlaceIds: summary.stops.map((s) => s.place.id),
        lastIntent: 'itinerary',
        turnCount: currentContext.turnCount + 1,
      },
    };
  }

  // Recommendation / Budget Recommendation / Area Exploration / Newcomer Help
  const scoredAll = scoreDestinations(availablePlaces, query, config);

  // Apply hard guards where appropriate so results stay accurate
  let filtered = scoredAll;

  if (query.area && query.area !== 'Jakarta') {
    const inDistrict = filtered.filter((s) => s.place.district === query.area);
    if (inDistrict.length > 0) filtered = inDistrict;
  }

  if (query.budgetConstraint === 'free' || query.budget === 0) {
    filtered = filtered.filter((s) => s.estimatedCost.min === 0);
  } else if (query.budget !== null) {
    const withinBudget = filtered.filter((s) => s.estimatedCost.min <= query.budget!);
    if (withinBudget.length > 0) filtered = withinBudget;
  } else if (query.budgetConstraint === 'low') {
    const affordable = filtered.filter(
      (s) => s.place.priceRange === 'Gratis' || s.place.priceRange === 'Rp (< 50rb)' || s.estimatedCost.min <= 45000
    );
    if (affordable.length > 0) filtered = affordable;
  }

  if (query.transport === 'MRT') {
    const nearMRT = filtered.filter((s) => (s.nearestRequestedTransit?.distanceKm ?? 99) <= 2.5);
    if (nearMRT.length > 0) filtered = nearMRT;
  }

  const topScored = filtered.filter((s) => s.score > 0).slice(0, 5);

  if (topScored.length === 0) {
    return {
      message: pickTemplate(config.responseTemplates.no_results, query.rawQuery),
      parsedQuery: query,
      matchedPlaces: [],
      updatedContext: {
        ...currentContext,
        area: query.area,
        categories: query.categories,
        preferences: query.preferences,
        budget: query.budget,
        budgetConstraint: query.budgetConstraint,
        transport: query.transport,
        visitor_type: query.visitor_type,
        lastIntent: query.intent,
        turnCount: currentContext.turnCount + 1,
      },
    };
  }

  let openingMessage = '';
  if (query.intent === 'newcomer_help') {
    openingMessage = pickTemplate(config.responseTemplates.newcomer_help, query.rawQuery);
  } else if (query.intent === 'area_exploration' && query.area && query.area !== 'Jakarta') {
    openingMessage = pickTemplate(config.responseTemplates.area_exploration, query.rawQuery).replace(
      '{area}',
      query.area
    );
  } else if (query.intent === 'budget_recommendation') {
    const budgetText =
      query.budget !== null
        ? ` dengan budget maksimal **${formatRupiah(query.budget)}**`
        : query.budgetConstraint === 'free'
        ? ' yang **gratis**'
        : ' yang ramah kantong';
    const areaText = query.area && query.area !== 'Jakarta' ? ` di **${query.area}**` : '';
    openingMessage = pickTemplate(config.responseTemplates.budget_recommendation, query.rawQuery)
      .replace('{budgetText}', budgetText)
      .replace('{areaText}', areaText);
  } else {
    const parts: string[] = [];
    if (query.categories.length > 0) parts.push(`kategori **${query.categories.join(', ')}**`);
    if (query.preferences.length > 0) {
      const readablePrefs = query.preferences
        .filter((p) => !p.startsWith('budget_'))
        .map((p) => p.replace('_', ' '));
      if (readablePrefs.length > 0) parts.push(`suasana **${readablePrefs.join(', ')}**`);
    }
    if (query.budget !== null) parts.push(`budget **${formatRupiah(query.budget)}**`);
    else if (query.budgetConstraint === 'low') parts.push('harga terjangkau');
    if (query.transport) parts.push(`akses dekat **${query.transport}**`);
    if (query.area && query.area !== 'Jakarta') parts.push(`di **${query.area}**`);
    if (query.visitor_type === 'first_time_visitor') parts.push('cocok untuk kunjungan pertama ke Jakarta');

    const criteriaSummary = parts.length > 0 ? ` (${parts.join(', ')})` : '';
    openingMessage = pickTemplate(config.responseTemplates.recommendation, query.rawQuery).replace(
      '{criteriaSummary}',
      criteriaSummary
    );
  }

  // Add concise factual highlight bullets grounded strictly in Place + transitData
  const highlightLines = topScored.slice(0, 3).map((item) => {
    const p = item.place;
    const transitSnippet =
      query.transport && item.nearestRequestedTransit
        ? `Dekat ${item.nearestRequestedTransit.station.name} (${item.nearestRequestedTransit.station.type}, ${item.nearestRequestedTransit.distanceKm} km)`
        : `Akses terdekat: ${item.nearestTransit.station.name} (${item.nearestTransit.station.type}, ${item.nearestTransit.distanceKm} km)`;
    return `• **${p.name}** (${p.district}) — ${p.priceEstimate || p.priceRange} • ${transitSnippet}`;
  });

  const followUps: string[] = [];
  if (topScored.length >= 2) {
    followUps.push('Bandingin dua tempat ini');
  }
  if (topScored[0]) {
    const shortName = topScored[0].place.name.split('(')[0].trim();
    followUps.push(`Ke ${shortName} naik apa?`);
    followUps.push(`Apa yang dekat ${shortName}?`);
  }

  return {
    message: `${openingMessage}\n\n${highlightLines.join('\n')}`,
    parsedQuery: query,
    matchedPlaces: topScored.map((s) => s.place),
    scoredPlaces: topScored,
    followUpSuggestions: followUps,
    updatedContext: {
      ...currentContext,
      area: query.area,
      categories: query.categories,
      preferences: query.preferences,
      budget: query.budget,
      budgetConstraint: query.budgetConstraint,
      transport: query.transport,
      visitor_type: query.visitor_type,
      lastAnchorPlaceId: topScored[0]?.place.id || null,
      lastRecommendedPlaceIds: topScored.map((s) => s.place.id),
      lastIntent: query.intent,
      turnCount: currentContext.turnCount + 1,
    },
  };
}
