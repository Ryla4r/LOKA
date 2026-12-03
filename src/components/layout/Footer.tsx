import React from 'react';
import { Link } from 'react-router-dom';
import { Sparkles } from 'lucide-react';

export const Footer: React.FC = () => {
  return (
    <footer className="mt-20 border-t border-stone-200/60 bg-white/60">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        
        {/* Main Footer - Satu Baris */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 lg:gap-10 items-start">

          {/* Brand */}
          <div className="space-y-3">
            <Link to="/" className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-[#F9DFDF] flex items-center justify-center text-[#3D5238] font-bold text-base">
                L
              </div>
              <span className="text-xl font-bold tracking-tight text-stone-900">
                LOKA
              </span>
            </Link>

            <p className="text-sm font-semibold text-stone-800">
              "Ada Apa di Jakarta?"
            </p>

            <p className="text-sm text-stone-600 leading-relaxed max-w-xs">
              Bingung mau ke mana? Yuk, cari tahu Jakarta. Platform discovery tempat seru, kuliner, dan hidden gem favoritmu di ibu kota.
            </p>
          </div>

          {/* Jelajahi Kota */}
          <div>
            <h4 className="text-xs font-bold text-stone-900 uppercase tracking-wider mb-4">
              Jelajahi Kota
            </h4>

            <ul className="space-y-2 text-xs sm:text-sm text-stone-600">
              <li>
                <Link to="/explore" className="hover:text-stone-900 transition-colors">
                  Explore Jakarta
                </Link>
              </li>

              <li>
                <Link to="/map" className="hover:text-stone-900 transition-colors">
                  Peta Interaktif
                </Link>
              </li>

              <li>
                <Link
                  to="/transport"
                  className="hover:text-stone-900 transition-colors font-semibold text-[#3D5238]"
                >
                  Panduan Transportasi Publik
                </Link>
              </li>

              <li>
                <Link to="/nearby" className="hover:text-stone-900 transition-colors">
                  Ada Apa di Sekitarku?
                </Link>
              </li>

              <li>
                <Link
                  to="/ai"
                  className="hover:text-stone-900 transition-colors flex items-center gap-1.5"
                >
                  <Sparkles size={13} className="text-[#3D5238]" />
                  <span>Tanya LOKA AI</span>
                </Link>
              </li>
            </ul>
          </div>

          {/* Fitur Wisatawan */}
          <div>
            <h4 className="text-xs font-bold text-stone-900 uppercase tracking-wider mb-4">
              Fitur Wisatawan
            </h4>

            <ul className="space-y-2 text-xs sm:text-sm text-stone-600">
              <li>
                <Link to="/itinerary" className="hover:text-stone-900 transition-colors">
                  Rencana Jalan-Jalan
                </Link>
              </li>

              <li>
                <Link to="/budget" className="hover:text-stone-900 transition-colors">
                  Kalkulator Budget Wisata
                </Link>
              </li>

              <li>
                <Link to="/compare" className="hover:text-stone-900 transition-colors">
                  Bandingkan Destinasi
                </Link>
              </li>

              <li>
                <Link to="/community" className="hover:text-stone-900 transition-colors">
                  Tips & Cerita Komunitas
                </Link>
              </li>

              <li>
                <Link to="/favorites" className="hover:text-stone-900 transition-colors">
                  Tempat Favorit Saya
                </Link>
              </li>
            </ul>
          </div>

          {/* Wilayah Jakarta */}
          <div>
            <h4 className="text-xs font-bold text-stone-900 uppercase tracking-wider mb-4">
              Wilayah Jakarta
            </h4>

            <ul className="space-y-2 text-xs sm:text-sm text-stone-600">
              <li>
                <Link to="/areas?district=Jakarta+Pusat" className="hover:text-stone-900 transition-colors">
                  Jakarta Pusat
                </Link>
              </li>

              <li>
                <Link to="/areas?district=Jakarta+Selatan" className="hover:text-stone-900 transition-colors">
                  Jakarta Selatan
                </Link>
              </li>

              <li>
                <Link to="/areas?district=Jakarta+Barat" className="hover:text-stone-900 transition-colors">
                  Jakarta Barat
                </Link>
              </li>

              <li>
                <Link to="/areas?district=Jakarta+Utara" className="hover:text-stone-900 transition-colors">
                  Jakarta Utara
                </Link>
              </li>

              <li>
                <Link to="/areas?district=Jakarta+Timur" className="hover:text-stone-900 transition-colors">
                  Jakarta Timur
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom */}
        <div className="mt-10 pt-6 border-t border-stone-200/60 flex flex-col sm:flex-row items-center justify-between text-xs text-stone-500 gap-3">
          <p>
            © {new Date().getFullYear()} LOKA. Hak Cipta Dilindungi.
          </p>

          <div className="flex items-center gap-6">
            <span className="text-stone-400">
              Temukan cerita dan ruang di Jakarta
            </span>

            <Link
              to="/admin"
              className="text-stone-400 hover:text-stone-600 transition-colors"
            >
              Admin Portal
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
};