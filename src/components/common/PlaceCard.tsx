'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Star, MapPin, Heart, Sparkles, Flame, Eye } from 'lucide-react';
import { Place } from '../../types';
import { useFavorites } from '../../context/FavoritesContext';

interface PlaceCardProps {
  place: Place;
  featured?: boolean;
}

export const PlaceCard: React.FC<PlaceCardProps> = ({ place, featured = false }) => {
  const { isFavorite, toggleFavorite } = useFavorites();
  const [isFavLoading, setIsFavLoading] = useState(false);
  const fav = isFavorite(place.id);

  const handleToggleFavorite = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsFavLoading(true);
    try {
      await toggleFavorite(place.id);
    } finally {
      setIsFavLoading(false);
    }
  };

  const mainPhoto =
    place.photos && place.photos.length > 0
      ? place.photos[0]
      : 'https://images.unsplash.com/photo-1596422846543-75c6fc197f07?auto=format&fit=crop&w=800&q=80';

  return (
    <div
      className={`group relative bg-white rounded-[28px] overflow-hidden border border-[#EFE9DF] shadow-[0_4px_20px_-4px_rgba(0,0,0,0.04)] hover:shadow-[0_14px_32px_-6px_rgba(0,0,0,0.08)] transition-all duration-300 flex flex-col ${
        featured ? 'md:col-span-2 md:flex-row' : ''
      }`}
    >
      {/* Photo Container */}
      <div
        className={`relative overflow-hidden bg-stone-100 ${
          featured ? 'md:w-1/2 h-72 md:h-auto min-h-[260px]' : 'h-64 sm:h-72 w-full'
        }`}
      >
        <img
          src={mainPhoto}
          alt={place.name}
          loading="lazy"
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
        />

        {/* Soft, gentle bottom gradient for readability */}
        <div className="absolute inset-0 bg-gradient-to-t from-stone-900/40 via-transparent to-transparent opacity-80" />

        {/* Category & Status Badges */}
        <div className="absolute top-3.5 left-3.5 flex flex-wrap gap-1.5 z-10">
          <span className="bg-white/95 backdrop-blur-md text-stone-900 text-xs font-semibold px-3 py-1 rounded-full shadow-2xs border border-stone-100">
            {place.category}
          </span>
          {place.isHiddenGem && (
            <span className="bg-[#3D5238] text-white text-[11px] font-medium px-2.5 py-1 rounded-full shadow-2xs">
              Hidden Gem
            </span>
          )}
          {place.isViral && (
            <span className="bg-[#F9DFDF] text-[#3D5238] text-[11px] font-semibold px-2.5 py-1 rounded-full shadow-2xs border border-[#F3C5C5]/60">
              Viral
            </span>
          )}
        </div>

        {/* Favorite Button */}
        <button
          onClick={handleToggleFavorite}
          disabled={isFavLoading}
          aria-label={fav ? 'Hapus dari favorit' : 'Simpan ke favorit'}
          className={`absolute top-3.5 right-3.5 p-2.5 rounded-full backdrop-blur-md transition-all duration-200 z-10 shadow-2xs ${
            fav
              ? 'bg-red-500 text-white scale-105'
              : 'bg-white/90 text-stone-700 hover:bg-white hover:text-red-500'
          }`}
        >
          <Heart size={16} className={fav ? 'fill-white' : ''} />
        </button>

        {/* Price & Rating Badge overlay on photo bottom */}
        <div className="absolute bottom-3 left-3.5 right-3.5 flex items-center justify-between text-xs z-10">
          <span className="bg-white/95 backdrop-blur-md text-stone-800 px-3 py-1 rounded-full font-semibold shadow-2xs">
            {place.priceRange}
          </span>
          <div className="flex items-center gap-1 bg-white/95 backdrop-blur-md text-stone-900 px-2.5 py-1 rounded-full font-bold shadow-2xs">
            <Star size={12} className="fill-amber-400 text-amber-400" />
            <span>{place.rating.toFixed(1)}</span>
            <span className="text-[10px] text-stone-400 font-normal">({place.reviewCount})</span>
          </div>
        </div>
      </div>

      {/* Content Container */}
      <div className={`p-5 sm:p-6 flex flex-col justify-between flex-1 ${featured ? 'md:w-1/2' : ''}`}>
        <div>
          {/* Location Area */}
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#3D5238] mb-1.5">
            <MapPin size={13} />
            <span>{place.district}</span>
          </div>

          {/* Place Name */}
          <Link href={`/place/${place.id}`}>
            <h3 className="text-lg sm:text-xl font-bold text-stone-900 group-hover:text-[#3D5238] transition-colors leading-snug line-clamp-1">
              {place.name}
            </h3>
          </Link>

          {/* Description */}
          <p className="mt-2 text-stone-600 text-xs sm:text-sm line-clamp-2 leading-relaxed">
            {place.description}
          </p>

          {/* Tags */}
          {place.tags && place.tags.length > 0 && (
            <div className="mt-3.5 flex flex-wrap gap-1.5">
              {place.tags.slice(0, 3).map((tag, idx) => (
                <span
                  key={idx}
                  className="text-[11px] font-medium bg-[#FEFCF3] border border-[#EFE9DF] text-stone-600 px-2.5 py-0.5 rounded-full"
                >
                  {tag}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="mt-5 pt-4 border-t border-[#EFE9DF] flex items-center justify-between">
          <div className="text-xs text-stone-500">
            <span className="font-semibold text-stone-700">{place.openingHours.split('(')[0].trim()}</span>
          </div>
          <Link
            href={`/place/${place.id}`}
            className="inline-flex items-center gap-1 text-xs font-bold text-[#3D5238] bg-[#EBF1EA] hover:bg-[#3D5238] hover:text-white px-3.5 py-1.5 rounded-full transition-colors"
          >
            <Eye size={13} />
            Lihat Detail
          </Link>
        </div>
      </div>
    </div>
  );
};
