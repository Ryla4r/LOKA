import { supabase, isSupabaseConfigured } from './supabase';
import { getFallbackPlaces, INITIAL_JAKARTA_PLACES } from '../data/initialPlaces';
import {
  Place,
  Review,
  Itinerary,
  BudgetPlan,
  CommunityPost,
} from '../types';

function mapPlaceRow(row: any): Place {
  return {
    id: String(row.id),
    name: row.name || '',
    slug: row.slug || undefined,
    category: row.category || 'Hidden Gem',
    district: row.district || 'Jakarta Selatan',
    address: row.address || '',
    lat: typeof row.lat === 'number' ? row.lat : Number(row.lat) || -6.2088,
    lng: typeof row.lng === 'number' ? row.lng : Number(row.lng) || 106.8456,
    priceRange: row.price_range || row.priceRange || 'Rp (< 50rb)',
    priceEstimate: row.price_estimate || row.priceEstimate || '',
    openingHours: row.opening_hours || row.openingHours || '10:00 - 22:00 WIB',
    phone: row.phone || undefined,
    website: row.website || undefined,
    instagram: row.instagram || undefined,
    tags: Array.isArray(row.tags) ? row.tags : [],
    facilities: Array.isArray(row.facilities) ? row.facilities : [],
    photos: Array.isArray(row.photos) ? row.photos : [],
    rating: typeof row.rating === 'number' ? row.rating : Number(row.rating) || 4.5,
    reviewCount: row.review_count ?? row.reviewCount ?? 0,
    popularityScore: row.popularity_score ?? row.popularityScore ?? 80,
    isHiddenGem: Boolean(row.is_hidden_gem ?? row.isHiddenGem),
    isViral: Boolean(row.is_viral ?? row.isViral),
    isTrending: Boolean(row.is_trending ?? row.isTrending),
    description: row.description || '',
    bestTimeToVisit: row.best_time_to_visit || row.bestTimeToVisit || undefined,
    createdAt: row.created_at || row.createdAt || undefined,
    updatedAt: row.updated_at || row.updatedAt || undefined,
  };
}

export async function fetchPlaces(): Promise<Place[]> {
  if (!isSupabaseConfigured) {
    return getFallbackPlaces();
  }

  try {
    const { data, error } = await supabase
      .from('places')
      .select('*')
      .order('popularity_score', { ascending: false });

    if (error || !data || data.length === 0) {
      return getFallbackPlaces();
    }

    return data.map(mapPlaceRow);
  } catch {
    return getFallbackPlaces();
  }
}

export async function fetchPlaceById(placeId: string): Promise<Place | null> {
  if (isSupabaseConfigured) {
    try {
      const { data, error } = await supabase
        .from('places')
        .select('*')
        .eq('id', placeId)
        .maybeSingle();

      if (!error && data) {
        return mapPlaceRow(data);
      }
    } catch {
      // fallback below
    }
  }

  const fallback = getFallbackPlaces();
  return (
    fallback.find((p) => p.id === placeId || p.slug === placeId) || null
  );
}

export async function fetchPlacesByIds(ids: string[]): Promise<Place[]> {
  if (ids.length === 0) return [];
  const all = await fetchPlaces();
  const idSet = new Set(ids);
  return all.filter((p) => idSet.has(p.id));
}

export async function fetchReviewsByPlace(placeId: string): Promise<Review[]> {
  if (!isSupabaseConfigured) return [];
  try {
    const { data, error } = await supabase
      .from('reviews')
      .select('*')
      .eq('place_id', placeId)
      .order('created_at', { ascending: false });

    if (error || !data) return [];
    return data.map((row: any) => ({
      id: String(row.id),
      placeId: row.place_id,
      userId: row.user_id,
      userName: row.user_name || 'Pengguna LOKA',
      userPhoto: row.user_photo || undefined,
      rating: Number(row.rating) || 5,
      comment: row.comment || '',
      createdAt: row.created_at || new Date().toISOString(),
    }));
  } catch {
    return [];
  }
}

export async function fetchAllReviews(): Promise<Review[]> {
  if (!isSupabaseConfigured) return [];
  try {
    const { data, error } = await supabase
      .from('reviews')
      .select('*')
      .order('created_at', { ascending: false });

    if (error || !data) return [];
    return data.map((row: any) => ({
      id: String(row.id),
      placeId: row.place_id,
      userId: row.user_id,
      userName: row.user_name || 'Pengguna LOKA',
      userPhoto: row.user_photo || undefined,
      rating: Number(row.rating) || 5,
      comment: row.comment || '',
      createdAt: row.created_at || new Date().toISOString(),
    }));
  } catch {
    return [];
  }
}

export async function createReview(review: Omit<Review, 'id'>): Promise<Review> {
  const { data, error } = await supabase
    .from('reviews')
    .insert({
      place_id: review.placeId,
      user_id: review.userId,
      user_name: review.userName,
      user_photo: review.userPhoto || null,
      rating: review.rating,
      comment: review.comment,
      created_at: review.createdAt,
    })
    .select('*')
    .single();

  if (error) throw error;
  return {
    id: String(data.id),
    placeId: data.place_id,
    userId: data.user_id,
    userName: data.user_name,
    userPhoto: data.user_photo || undefined,
    rating: Number(data.rating),
    comment: data.comment,
    createdAt: data.created_at,
  };
}

export async function deleteReviewById(reviewId: string): Promise<void> {
  const { error } = await supabase.from('reviews').delete().eq('id', reviewId);
  if (error) throw error;
}

export async function fetchUserItineraries(userId: string): Promise<Itinerary[]> {
  if (!isSupabaseConfigured) return [];
  try {
    const { data, error } = await supabase
      .from('itineraries')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error || !data) return [];
    return data.map((row: any) => ({
      id: String(row.id),
      userId: row.user_id,
      title: row.title || 'Rencana Jakarta',
      duration: row.duration || '1 Hari',
      budget: row.budget || 'Sedang',
      district: row.district || 'Semua Wilayah',
      interests: Array.isArray(row.interests) ? row.interests : [],
      items: Array.isArray(row.items) ? row.items : [],
      createdAt: row.created_at || new Date().toISOString(),
    }));
  } catch {
    return [];
  }
}

export async function createItinerary(
  itinerary: Omit<Itinerary, 'id'>
): Promise<Itinerary> {
  const { data, error } = await supabase
    .from('itineraries')
    .insert({
      user_id: itinerary.userId,
      title: itinerary.title,
      duration: itinerary.duration,
      budget: itinerary.budget,
      district: itinerary.district,
      interests: itinerary.interests,
      items: itinerary.items,
      created_at: itinerary.createdAt,
    })
    .select('*')
    .single();

  if (error) throw error;
  return {
    id: String(data.id),
    userId: data.user_id,
    title: data.title,
    duration: data.duration,
    budget: data.budget,
    district: data.district,
    interests: data.interests || [],
    items: data.items || [],
    createdAt: data.created_at,
  };
}

export async function deleteItineraryById(
  itineraryId: string,
  userId: string
): Promise<void> {
  const { error } = await supabase
    .from('itineraries')
    .delete()
    .eq('id', itineraryId)
    .eq('user_id', userId);
  if (error) throw error;
}

export async function fetchUserBudgetPlans(userId: string): Promise<BudgetPlan[]> {
  if (!isSupabaseConfigured) return [];
  try {
    const { data, error } = await supabase
      .from('budget_plans')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error || !data) return [];
    return data.map((row: any) => ({
      id: String(row.id),
      userId: row.user_id,
      title: row.title,
      totalBudget: Number(row.total_budget) || 0,
      durationDays: Number(row.duration_days) || 1,
      travelerCount: Number(row.traveler_count) || 1,
      dailyBudgetPerPerson: Number(row.daily_budget_per_person) || 0,
      targetCategory: row.target_category || 'Santai',
      transportEstimate: Number(row.transport_estimate) || 0,
      foodEstimate: Number(row.food_estimate) || 0,
      ticketEstimate: Number(row.ticket_estimate) || 0,
      leisureEstimate: Number(row.leisure_estimate) || 0,
      selectedPlaceIds: Array.isArray(row.selected_place_ids)
        ? row.selected_place_ids
        : [],
      notes: row.notes || undefined,
      createdAt: row.created_at || new Date().toISOString(),
    }));
  } catch {
    return [];
  }
}

export async function createBudgetPlan(
  plan: Omit<BudgetPlan, 'id'>
): Promise<BudgetPlan> {
  const { data, error } = await supabase
    .from('budget_plans')
    .insert({
      user_id: plan.userId,
      title: plan.title,
      total_budget: plan.totalBudget,
      duration_days: plan.durationDays,
      traveler_count: plan.travelerCount,
      daily_budget_per_person: plan.dailyBudgetPerPerson,
      target_category: plan.targetCategory,
      transport_estimate: plan.transportEstimate,
      food_estimate: plan.foodEstimate,
      ticket_estimate: plan.ticketEstimate,
      leisure_estimate: plan.leisureEstimate,
      selected_place_ids: plan.selectedPlaceIds,
      notes: plan.notes || null,
      created_at: plan.createdAt,
    })
    .select('*')
    .single();

  if (error) throw error;
  return {
    ...plan,
    id: String(data.id),
  };
}

export async function deleteBudgetPlanById(
  planId: string,
  userId: string
): Promise<void> {
  const { error } = await supabase
    .from('budget_plans')
    .delete()
    .eq('id', planId)
    .eq('user_id', userId);
  if (error) throw error;
}

export async function fetchCommunityPosts(): Promise<CommunityPost[]> {
  if (!isSupabaseConfigured) return [];
  try {
    const { data, error } = await supabase
      .from('community_posts')
      .select('*')
      .order('created_at', { ascending: false });

    if (error || !data) return [];
    return data.map((row: any) => ({
      id: String(row.id),
      userId: row.user_id,
      userName: row.user_name || 'Warga LOKA',
      userPhoto: row.user_photo || undefined,
      title: row.title || '',
      category: row.category || 'Tips Transportasi',
      content: row.content || '',
      district: row.district || undefined,
      relatedPlaceName: row.related_place_name || undefined,
      relatedPlaceId: row.related_place_id || undefined,
      likes: Array.isArray(row.likes) ? row.likes : [],
      likesCount: Number(row.likes_count) || 0,
      createdAt: row.created_at || new Date().toISOString(),
    }));
  } catch {
    return [];
  }
}

export async function createCommunityPost(
  post: Omit<CommunityPost, 'id'>
): Promise<CommunityPost> {
  const { data, error } = await supabase
    .from('community_posts')
    .insert({
      user_id: post.userId,
      user_name: post.userName,
      user_photo: post.userPhoto || null,
      title: post.title,
      category: post.category,
      content: post.content,
      district: post.district || null,
      related_place_name: post.relatedPlaceName || null,
      related_place_id: post.relatedPlaceId || null,
      likes: post.likes,
      likes_count: post.likesCount,
      created_at: post.createdAt,
    })
    .select('*')
    .single();

  if (error) throw error;
  return {
    ...post,
    id: String(data.id),
  };
}

export async function updateCommunityPostLikes(
  postId: string,
  likes: string[]
): Promise<void> {
  const { error } = await supabase
    .from('community_posts')
    .update({ likes, likes_count: likes.length })
    .eq('id', postId);
  if (error) throw error;
}

export async function deleteCommunityPostById(postId: string): Promise<void> {
  const { error } = await supabase
    .from('community_posts')
    .delete()
    .eq('id', postId);
  if (error) throw error;
}

export async function upsertPlaceInSupabase(
  placeData: Omit<Place, 'id'>,
  placeId?: string
): Promise<void> {
  const id = placeId || `jkt-place-${Date.now()}`;
  const payload = {
    id,
    name: placeData.name,
    slug: placeData.slug || null,
    category: placeData.category,
    district: placeData.district,
    address: placeData.address,
    lat: placeData.lat,
    lng: placeData.lng,
    price_range: placeData.priceRange,
    price_estimate: placeData.priceEstimate || null,
    opening_hours: placeData.openingHours,
    phone: placeData.phone || null,
    website: placeData.website || null,
    instagram: placeData.instagram || null,
    tags: placeData.tags,
    facilities: placeData.facilities,
    photos: placeData.photos,
    rating: placeData.rating,
    review_count: placeData.reviewCount,
    popularity_score: placeData.popularityScore,
    is_hidden_gem: Boolean(placeData.isHiddenGem),
    is_viral: Boolean(placeData.isViral),
    is_trending: Boolean(placeData.isTrending),
    description: placeData.description,
    best_time_to_visit: placeData.bestTimeToVisit || null,
    updated_at: new Date().toISOString(),
  };

  const { error } = await supabase
    .from('places')
    .upsert(payload, { onConflict: 'id' });
  if (error) throw error;
}

export async function deletePlaceById(placeId: string): Promise<void> {
  const { error } = await supabase.from('places').delete().eq('id', placeId);
  if (error) throw error;
}

export async function seedPlacesToSupabase(): Promise<number> {
  const rows = INITIAL_JAKARTA_PLACES.map((p, index) => ({
    id: `jkt-place-${index + 1}`,
    name: p.name,
    slug: p.slug || null,
    category: p.category,
    district: p.district,
    address: p.address,
    lat: p.lat,
    lng: p.lng,
    price_range: p.priceRange,
    price_estimate: p.priceEstimate || null,
    opening_hours: p.openingHours,
    phone: p.phone || null,
    website: p.website || null,
    instagram: p.instagram || null,
    tags: p.tags,
    facilities: p.facilities,
    photos: p.photos,
    rating: p.rating,
    review_count: p.reviewCount,
    popularity_score: p.popularityScore,
    is_hidden_gem: Boolean(p.isHiddenGem),
    is_viral: Boolean(p.isViral),
    is_trending: Boolean(p.isTrending),
    description: p.description,
    best_time_to_visit: p.bestTimeToVisit || null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  }));

  const { error } = await supabase
    .from('places')
    .upsert(rows, { onConflict: 'id' });
  if (error) throw error;
  return rows.length;
}
