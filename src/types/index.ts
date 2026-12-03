export type District = 
  | 'Jakarta Pusat'
  | 'Jakarta Selatan'
  | 'Jakarta Barat'
  | 'Jakarta Timur'
  | 'Jakarta Utara';

export type CategoryType = 
  | 'Kuliner'
  | 'Cafe'
  | 'Hidden Gem'
  | 'Tempat Foto'
  | 'Taman'
  | 'Museum'
  | 'Belanja'
  | 'Hiburan'
  | 'Keluarga'
  | 'Night Spot';

export type PriceRange = 'Gratis' | 'Rp (< 50rb)' | 'RpRp (50rb - 100rb)' | 'RpRpRp (> 100rb)';

export interface Place {
  id: string;
  name: string;
  slug?: string;
  category: CategoryType;
  district: District;
  address: string;
  lat: number;
  lng: number;
  priceRange: PriceRange;
  priceEstimate?: string;
  openingHours: string;
  phone?: string;
  website?: string;
  instagram?: string;
  tags: string[];
  facilities: string[];
  photos: string[];
  rating: number;
  reviewCount: number;
  popularityScore: number;
  isHiddenGem?: boolean;
  isViral?: boolean;
  isTrending?: boolean;
  description: string;
  bestTimeToVisit?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface Review {
  id: string;
  placeId: string;
  userId: string;
  userName: string;
  userPhoto?: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface Favorite {
  id: string;
  userId: string;
  placeId: string;
  createdAt: string;
}

export interface ItineraryItem {
  time: string;
  placeId: string;
  placeName: string;
  category: string;
  activity: string;
  estimatedCost: string;
  note?: string;
}

export interface Itinerary {
  id: string;
  userId: string;
  title: string;
  duration: string;
  budget: string;
  district: string;
  interests: string[];
  items: ItineraryItem[];
  createdAt: string;
}

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string;
  role: 'user' | 'admin';
  createdAt: string;
}

export interface AppNotification {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: 'favorite' | 'review' | 'itinerary' | 'system';
  read: boolean;
  createdAt: string;
}

export interface MoodOption {
  id: string;
  title: string;
  emoji: string;
  category?: CategoryType;
  tag?: string;
  description: string;
}

export interface TransitStation {
  id: string;
  name: string;
  type: 'MRT' | 'TransJakarta' | 'KRL' | 'LRT';
  line: string;
  lat: number;
  lng: number;
  district: District;
  isInterchange?: boolean;
  transfersTo?: string[];
  tips?: string;
}

export interface BudgetPlan {
  id: string;
  userId: string;
  title: string;
  totalBudget: number;
  durationDays: number;
  travelerCount: number;
  dailyBudgetPerPerson: number;
  targetCategory: string;
  transportEstimate: number;
  foodEstimate: number;
  ticketEstimate: number;
  leisureEstimate: number;
  selectedPlaceIds: string[];
  notes?: string;
  createdAt: string;
}

export interface CommunityPost {
  id: string;
  userId: string;
  userName: string;
  userPhoto?: string;
  title: string;
  category: 'Tips Transportasi' | 'Rekomendasi Kuliner' | 'Hidden Gem' | 'Spot Foto' | 'Panduan Hemat' | 'Info Event';
  content: string;
  district?: District;
  relatedPlaceName?: string;
  relatedPlaceId?: string;
  likes: string[]; // user IDs who liked
  likesCount: number;
  createdAt: string;
}
