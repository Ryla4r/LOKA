'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Home,
  Compass,
  MapPin,
  Heart,
  Sparkles,
  Search,
  User as UserIcon,
  Menu,
  X,
  ShieldCheck,
  LogOut,
  CalendarDays,
  Train,
  LocateFixed,
  Wallet,
  Landmark,
  GitCompare,
  MessageSquare,
  ChevronDown,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useFavorites } from '../../context/FavoritesContext';

export const Navbar: React.FC = () => {
  const pathname = usePathname();
  const router = useRouter();
  const { user, profile, isAdmin, logout } = useAuth();
  const { favorites } = useFavorites();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const [featuresDropdownOpen, setFeaturesDropdownOpen] = useState(false);
  const [quickSearchInput, setQuickSearchInput] = useState('');
  const [showSearchModal, setShowSearchModal] = useState(false);

  // Lock background body scroll when mobile menu is open
  useEffect(() => {
    if (mobileMenuOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileMenuOpen]);

  // Automatically close drawer when route changes
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  // Close drawer on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Public desktop navigation (visitors not logged in)
  // Strictly: Home, Explore, Peta, Transportasi, Sekitarku, LOKA AI
  const publicNavLinks = [
    { name: 'Home', path: '/', icon: Home },
    { name: 'Explore', path: '/explore', icon: Compass },
    { name: 'Peta', path: '/map', icon: MapPin },
    { name: 'Transportasi', path: '/transport', icon: Train },
    { name: 'Sekitarku', path: '/nearby', icon: LocateFixed },
    { name: 'LOKA AI', path: '/ai', icon: Sparkles },
  ];

  // Member desktop navigation (authenticated users)
  const memberNavLinks = [
    { name: 'Home', path: '/', icon: Home },
    { name: 'Explore', path: '/explore', icon: Compass },
    { name: 'Peta', path: '/map', icon: MapPin },
    { name: 'Transportasi', path: '/transport', icon: Train },
    { name: 'Sekitarku', path: '/nearby', icon: LocateFixed },
    { name: 'Itinerary', path: '/itinerary', icon: CalendarDays },
  ];

  // Mobile navigation list for public visitors
  const publicMobileMainMenu = [
    { name: 'Home', path: '/', icon: Home },
    { name: 'Explore', path: '/explore', icon: Compass },
    { name: 'Peta', path: '/map', icon: MapPin },
    { name: 'Transportasi', path: '/transport', icon: Train },
    { name: 'Sekitarku', path: '/nearby', icon: LocateFixed },
    { name: 'LOKA AI', path: '/ai', icon: Sparkles },
  ];

  // Mobile navigation list for authenticated members
  const memberMobileMainMenu = [
    { name: 'Home', path: '/', icon: Home },
    { name: 'Explore', path: '/explore', icon: Compass },
    { name: 'Peta', path: '/map', icon: MapPin },
    { name: 'Transportasi', path: '/transport', icon: Train },
    { name: 'Sekitarku', path: '/nearby', icon: LocateFixed },
    { name: 'Itinerary', path: '/itinerary', icon: CalendarDays },
    { name: 'LOKA AI', path: '/ai', icon: Sparkles },
    { name: 'Tempat Favorit', path: '/favorites', icon: Heart, badge: favorites.length },
  ];

  const companionFeatures = [
    { name: 'Kalkulator Budget', path: '/budget', icon: Wallet, desc: 'Hitung alokasi biaya wisata & transport' },
    { name: 'Panduan 5 Wilayah', path: '/areas', icon: Landmark, desc: 'Eksplorasi karakter & kuliner khas per kota' },
    { name: 'Bandingkan Destinasi', path: '/compare', icon: GitCompare, desc: 'Komparasi fasilitas & harga berdampingan' },
    { name: 'Tips Komunitas', path: '/community', icon: MessageSquare, desc: 'Cerita, rute anti-macet & hidden gem warga' },
  ];

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (quickSearchInput.trim()) {
      setShowSearchModal(false);
      router.push(`/explore?q=${encodeURIComponent(quickSearchInput.trim())}`);
      setQuickSearchInput('');
    }
  };

  const isActive = (path: string) => {
    if (path === '/' && pathname !== '/') return false;
    return pathname.startsWith(path);
  };

  return (
    <>
      <header className="sticky top-4 z-40 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full transition-all duration-300">
        <div className="bg-white/95 backdrop-blur-md rounded-full px-5 py-3 shadow-[0_4px_20px_-4px_rgba(0,0,0,0.05)] border border-[#EFE9DF] flex items-center justify-between">
          {/* Brand Logo on the left */}
          <Link href="/" className="flex items-center gap-2.5 group">
            <div className="w-9 h-9 rounded-full bg-[#F9DFDF] flex items-center justify-center text-stone-900 font-bold text-base transition-transform group-hover:scale-105">
              <span className="text-[#3D5238]">L</span>
            </div>
            <div className="flex flex-col">
              <span className="text-xl font-bold tracking-tight text-stone-900 group-hover:text-[#3D5238] transition-colors leading-none">
                LOKA
              </span>
              <span className="text-[10px] font-medium text-stone-400 hidden sm:inline mt-0.5">
                Ada Apa di Jakarta?
              </span>
            </div>
          </Link>

          {/* Desktop Navigation Links in the center */}
          <nav className="hidden lg:flex items-center gap-1 xl:gap-1.5">
            {/* If NOT logged in: strictly show public navigation (Home, Explore, Peta, Transportasi, Sekitarku, LOKA AI) */}
            {!user ? (
              publicNavLinks.map((link) => {
                const active = isActive(link.path);
                const IconComponent = link.icon;
                return (
                  <Link
                    key={link.path}
                    href={link.path}
                    className={`px-3 py-1.5 rounded-full text-xs xl:text-sm font-semibold transition-all duration-200 flex items-center gap-1.5 relative ${
                      active
                        ? 'bg-[#3D5238] text-white shadow-xs'
                        : 'text-stone-600 hover:text-stone-900 hover:bg-[#F9DFDF]/30'
                    }`}
                  >
                    <IconComponent
                      size={14}
                      className={active ? 'text-white' : 'text-stone-400'}
                    />
                    <span>{link.name}</span>
                  </Link>
                );
              })
            ) : (
              /* If logged in: show full member navigation */
              <>
                {memberNavLinks.map((link) => {
                  const active = isActive(link.path);
                  const IconComponent = link.icon;
                  return (
                    <Link
                      key={link.path}
                      href={link.path}
                      className={`px-3 py-1.5 rounded-full text-xs xl:text-sm font-semibold transition-all duration-200 flex items-center gap-1.5 relative ${
                        active
                          ? 'bg-[#3D5238] text-white shadow-xs'
                          : 'text-stone-600 hover:text-stone-900 hover:bg-[#F9DFDF]/30'
                      }`}
                    >
                      <IconComponent
                        size={14}
                        className={active ? 'text-white' : 'text-stone-400'}
                      />
                      <span>{link.name}</span>
                    </Link>
                  );
                })}

                {/* Fitur Wisata Dropdown */}
                <div className="relative">
                  <button
                    onClick={() => setFeaturesDropdownOpen(!featuresDropdownOpen)}
                    className={`px-3 py-1.5 rounded-full text-xs xl:text-sm font-semibold transition-all duration-200 flex items-center gap-1.5 ${
                      companionFeatures.some((f) => isActive(f.path))
                        ? 'bg-[#3D5238] text-white shadow-xs'
                        : 'text-stone-600 hover:text-stone-900 hover:bg-[#F9DFDF]/30'
                    }`}
                  >
                    <span>Fitur</span>
                    <ChevronDown size={13} className="opacity-70" />
                  </button>

                  {featuresDropdownOpen && (
                    <div
                      onMouseLeave={() => setFeaturesDropdownOpen(false)}
                      className="absolute left-0 mt-2 w-64 bg-white rounded-2xl shadow-xl border border-stone-200/80 p-2 z-50 animate-in fade-in slide-in-from-top-2 duration-150"
                    >
                      {companionFeatures.map((f) => {
                        const active = isActive(f.path);
                        return (
                          <Link
                            key={f.path}
                            href={f.path}
                            onClick={() => setFeaturesDropdownOpen(false)}
                            className={`flex items-start gap-2.5 p-2.5 rounded-xl transition-colors ${
                              active
                                ? 'bg-[#EBF1EA] text-[#3D5238]'
                                : 'text-stone-700 hover:bg-stone-50'
                            }`}
                          >
                            <div className="p-1.5 rounded-lg bg-[#F9DFDF]/50 text-[#3D5238] mt-0.5">
                              <f.icon size={15} />
                            </div>
                            <div>
                              <div className="text-xs font-bold">{f.name}</div>
                              <div className="text-[10px] text-stone-500 leading-tight mt-0.5">
                                {f.desc}
                              </div>
                            </div>
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* LOKA AI */}
                <Link
                  href="/ai"
                  className={`px-3 py-1.5 rounded-full text-xs xl:text-sm font-semibold transition-all duration-200 flex items-center gap-1.5 ${
                    isActive('/ai')
                      ? 'bg-[#3D5238] text-white shadow-xs'
                      : 'text-stone-600 hover:text-stone-900 hover:bg-[#F9DFDF]/30'
                  }`}
                >
                  <Sparkles size={14} className={isActive('/ai') ? 'text-white' : 'text-[#3D5238]'} />
                  <span>LOKA AI</span>
                </Link>

                {/* Favorit with Badge */}
                <Link
                  href="/favorites"
                  className={`p-1.5 px-2.5 rounded-full text-xs font-semibold transition-all duration-200 flex items-center gap-1 ${
                    isActive('/favorites')
                      ? 'bg-[#3D5238] text-white shadow-xs'
                      : 'text-stone-600 hover:text-stone-900 hover:bg-[#F9DFDF]/30'
                  }`}
                  title="Tempat Favorit"
                >
                  <Heart size={15} className={isActive('/favorites') ? 'text-white' : 'text-stone-500'} />
                  {favorites.length > 0 && (
                    <span className="text-[10px] font-bold px-1.5 py-0.2 rounded-full bg-[#F9DFDF] text-stone-900">
                      {favorites.length}
                    </span>
                  )}
                </Link>
              </>
            )}
          </nav>

          {/* Right Action Section: Search, Admin, Profile / Login */}
          <div className="flex items-center gap-2 sm:gap-2.5">
            {/* Quick Search Button */}
            <button
              onClick={() => setShowSearchModal(true)}
              aria-label="Cari tempat di Jakarta"
              className="p-2 text-stone-600 hover:text-stone-900 hover:bg-[#F9DFDF]/30 rounded-full transition-colors"
            >
              <Search size={18} />
            </button>

            {/* Admin Badge link if admin */}
            {isAdmin && (
              <Link
                href="/admin"
                className="hidden lg:flex items-center gap-1 text-xs font-bold px-3 py-1.5 rounded-full bg-[#EBF1EA] text-[#3D5238] hover:bg-[#dfe9dc] transition-colors border border-[#3D5238]/20"
              >
                <ShieldCheck size={14} />
                <span>Admin</span>
              </Link>
            )}

            {/* User Profile / Login */}
            {user ? (
              <div className="relative">
                <button
                  onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                  className="flex items-center gap-2 p-1 pl-1.5 pr-2.5 rounded-full border border-stone-200/90 hover:bg-[#FEFCF3] transition-colors"
                >
                  <img
                    src={profile?.photoURL || user.user_metadata?.avatar_url || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80'}
                    alt="Foto Profil"
                    className="w-7 h-7 rounded-full object-cover border border-stone-200"
                  />
                  <span className="text-xs font-semibold text-stone-800 max-w-[85px] truncate hidden sm:inline">
                    {profile?.displayName || (user.user_metadata?.full_name || user.user_metadata?.name) || 'Akun'}
                  </span>
                </button>

                {/* Dropdown Menu */}
                {userDropdownOpen && (
                  <div className="absolute right-0 mt-2 w-52 bg-white rounded-2xl shadow-xl border border-stone-100 py-2 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
                    <div className="px-4 py-2 border-b border-stone-100">
                      <p className="text-xs font-bold text-stone-900 truncate">
                        {profile?.displayName || (user.user_metadata?.full_name || user.user_metadata?.name) || 'User'}
                      </p>
                      <p className="text-[11px] text-stone-500 truncate">{user.email}</p>
                    </div>
                    <Link
                      href="/profile"
                      onClick={() => setUserDropdownOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-stone-700 hover:bg-stone-50 transition-colors"
                    >
                      <UserIcon size={14} className="text-stone-400" />
                      Profil Saya
                    </Link>
                    <Link
                      href="/favorites"
                      onClick={() => setUserDropdownOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-stone-700 hover:bg-stone-50 transition-colors"
                    >
                      <Heart size={14} className="text-stone-400" />
                      Tempat Favorit ({favorites.length})
                    </Link>
                    <Link
                      href="/itinerary"
                      onClick={() => setUserDropdownOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-stone-700 hover:bg-stone-50 transition-colors"
                    >
                      <CalendarDays size={14} className="text-stone-400" />
                      Rencana Jalan-Jalan
                    </Link>
                    <Link
                      href="/budget"
                      onClick={() => setUserDropdownOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-stone-700 hover:bg-stone-50 transition-colors"
                    >
                      <Wallet size={14} className="text-stone-400" />
                      Rencana Budget Saya
                    </Link>
                    {isAdmin && (
                      <Link
                        href="/admin"
                        onClick={() => setUserDropdownOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2 text-xs font-bold text-[#3D5238] hover:bg-[#EBF1EA]/60 transition-colors"
                      >
                        <ShieldCheck size={14} />
                        Admin Panel
                      </Link>
                    )}
                    <div className="border-t border-stone-100 mt-1 pt-1">
                      <button
                        onClick={async () => {
                          setUserDropdownOpen(false);
                          await logout();
                          router.push('/');
                        }}
                        className="w-full flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-red-600 hover:bg-red-50 transition-colors text-left"
                      >
                        <LogOut size={14} />
                        Keluar
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <Link
                href="/login"
                className="px-4 py-1.5 rounded-full text-xs font-bold bg-[#3D5238] hover:bg-[#32432E] text-white shadow-xs transition-colors"
              >
                Masuk
              </Link>
            )}

            {/* Mobile Menu Hamburger */}
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 text-stone-700 hover:text-stone-900 rounded-full transition-colors active:scale-95"
              aria-label="Buka Menu Navigasi"
              aria-expanded={mobileMenuOpen}
            >
              <Menu size={20} />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Backdrop Overlay */}
      <div
        className={`fixed inset-0 z-50 bg-stone-900/40 backdrop-blur-xs transition-opacity duration-300 lg:hidden ${
          mobileMenuOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
        onClick={() => setMobileMenuOpen(false)}
        aria-hidden="true"
      />

      {/* Left Mobile Navigation Drawer */}
      <aside
        className={`fixed top-0 left-0 bottom-0 z-50 w-[84vw] max-w-[340px] sm:max-w-[360px] h-full bg-[#FEFCF3] border-r border-[#EFE9DF] shadow-2xl flex flex-col justify-between overflow-hidden transition-transform duration-300 ease-out lg:hidden ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
        role="dialog"
        aria-modal="true"
        aria-label="Menu Navigasi Mobile LOKA"
      >
        {/* DRAWER HEADER */}
        <div className="p-4 sm:p-5 border-b border-[#EFE9DF] bg-white flex items-center justify-between gap-2 shrink-0">
          {/* Brand Logo & Name */}
          <Link
            href="/"
            onClick={() => setMobileMenuOpen(false)}
            className="flex items-center gap-2.5 group"
          >
            <div className="w-9 h-9 rounded-full bg-[#F9DFDF] flex items-center justify-center text-stone-900 font-extrabold text-base transition-transform group-hover:scale-105 font-heading">
              <span className="text-[#3D5238]">L</span>
            </div>
            <div className="flex flex-col text-left">
              <span className="font-heading font-extrabold text-[17px] tracking-tight text-stone-900 leading-none">
                LOKA
              </span>
              <span className="font-body font-normal text-[11px] text-stone-500 mt-1 tracking-normal leading-none">
                Ada Apa di Jakarta?
              </span>
            </div>
          </Link>

          {/* Header Action Shortcuts */}
          <div className="flex items-center gap-1">
            {/* Search shortcut */}
            <button
              onClick={() => {
                setMobileMenuOpen(false);
                setShowSearchModal(true);
              }}
              aria-label="Cari Tempat"
              title="Cari Tempat"
              className="p-2 text-stone-600 hover:text-stone-900 hover:bg-[#F9DFDF]/40 rounded-full transition-colors"
            >
              <Search size={17} />
            </button>

            {/* User Profile shortcut (only shown if user is authenticated) */}
            {user && (
              <Link
                href="/profile"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Profil Pengguna"
                title="Profil Saya"
                className="p-1 text-stone-600 hover:text-stone-900 hover:bg-[#F9DFDF]/40 rounded-full transition-colors flex items-center justify-center"
              >
                <img
                  src={profile?.photoURL || user.user_metadata?.avatar_url || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80'}
                  alt="Foto Profil"
                  className="w-7 h-7 rounded-full object-cover border border-stone-200"
                />
              </Link>
            )}

            {/* Close Button */}
            <button
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Tutup Menu"
              className="p-2 text-stone-600 hover:text-stone-900 bg-stone-100 hover:bg-stone-200 rounded-full transition-colors ml-0.5"
            >
              <X size={17} />
            </button>
          </div>
        </div>

        {/* DRAWER SCROLLABLE NAVIGATION BODY */}
        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-6 overscroll-contain">
          {/* MAIN MENU */}
          <div>
            <div className="px-3 pb-2 font-heading font-semibold text-[11px] text-stone-400 uppercase tracking-wider">
              Menu Utama
            </div>
            <nav className="space-y-1">
              {(user ? memberMobileMainMenu : publicMobileMainMenu).map((link) => {
                const active = isActive(link.path);
                const IconComponent = link.icon;
                return (
                  <Link
                    key={link.path}
                    href={link.path}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`w-full px-3.5 py-2.5 rounded-2xl text-[13.5px] transition-all duration-150 flex items-center justify-between group ${
                      active
                        ? 'bg-[#3D5238] text-white shadow-xs font-heading font-semibold tracking-tight'
                        : 'text-stone-700 hover:text-stone-950 hover:bg-white border border-transparent hover:border-[#EFE9DF] font-heading font-medium tracking-tight'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-8 h-8 rounded-xl flex items-center justify-center transition-colors ${
                          active
                            ? 'bg-white/20 text-white'
                            : 'bg-[#F9DFDF]/40 text-[#3D5238] group-hover:bg-[#F9DFDF]'
                        }`}
                      >
                        <IconComponent size={16} />
                      </div>
                      <span>{link.name}</span>
                    </div>

                    {(link as any).badge !== undefined && typeof (link as any).badge === 'number' && (link as any).badge > 0 && (
                      <span
                        className={`font-body font-medium text-[10.5px] tracking-normal px-2 py-0.5 rounded-full ${
                          active ? 'bg-white text-[#3D5238]' : 'bg-[#F9DFDF] text-stone-900'
                        }`}
                      >
                        {(link as any).badge}
                      </span>
                    )}
                  </Link>
                );
              })}
            </nav>
          </div>

          {/* TRAVEL TOOLS */}
          <div>
            <div className="px-3 pb-2 font-heading font-semibold text-[11px] text-stone-400 uppercase tracking-wider">
              Fitur Wisatawan
            </div>
            <nav className="space-y-1">
              {companionFeatures.map((f) => {
                const active = isActive(f.path);
                const IconComponent = f.icon;
                return (
                  <Link
                    key={f.path}
                    href={f.path}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`w-full px-3.5 py-2.5 rounded-2xl transition-all duration-150 flex items-center justify-between group ${
                      active
                        ? 'bg-[#3D5238] text-white shadow-xs'
                        : 'text-stone-700 hover:text-stone-950 hover:bg-white border border-transparent hover:border-[#EFE9DF]'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-8 h-8 rounded-xl flex items-center justify-center transition-colors shrink-0 ${
                          active
                            ? 'bg-white/20 text-white'
                            : 'bg-[#F9DFDF]/40 text-[#3D5238] group-hover:bg-[#F9DFDF]'
                        }`}
                      >
                        <IconComponent size={16} />
                      </div>
                      <div className="flex flex-col text-left">
                        <span
                          className={`font-heading text-[13.5px] tracking-tight ${
                            active ? 'font-semibold text-white' : 'font-medium text-stone-800'
                          }`}
                        >
                          {f.name}
                        </span>
                        <span
                          className={`font-body font-normal text-[11px] leading-snug tracking-normal mt-0.5 ${
                            active ? 'text-white/85' : 'text-stone-500'
                          }`}
                        >
                          {f.desc}
                        </span>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </nav>
          </div>

          {/* ADMIN (Only visible to authorized administrators) */}
          {isAdmin && (
            <div>
              <div className="px-3 pb-2 font-heading font-semibold text-[11px] text-stone-400 uppercase tracking-wider">
                Administrasi
              </div>
              <Link
                href="/admin"
                onClick={() => setMobileMenuOpen(false)}
                className={`w-full px-3.5 py-2.5 rounded-2xl font-heading font-semibold text-[13.5px] tracking-tight transition-all duration-150 flex items-center gap-3 ${
                  isActive('/admin')
                    ? 'bg-[#3D5238] text-white shadow-xs'
                    : 'bg-[#EBF1EA] text-[#3D5238] hover:bg-[#dfe9dc] border border-[#3D5238]/20'
                }`}
              >
                <div className="w-8 h-8 rounded-xl bg-white/60 flex items-center justify-center text-[#3D5238]">
                  <ShieldCheck size={16} />
                </div>
                <span>Admin Dashboard</span>
              </Link>
            </div>
          )}
        </div>

        {/* DRAWER FOOTER / USER & AUTH SECTION */}
        <div className="p-4 border-t border-[#EFE9DF] bg-white shrink-0 space-y-3">
          {user ? (
            <div className="space-y-2">
              <Link
                href="/profile"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-3 p-2 rounded-2xl hover:bg-[#FEFCF3] transition-colors group"
              >
                <img
                  src={profile?.photoURL || user.user_metadata?.avatar_url || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80'}
                  alt="Foto Profil"
                  className="w-9 h-9 rounded-full object-cover border border-stone-200"
                />
                <div className="flex-1 min-w-0 text-left">
                  <p className="font-heading font-semibold text-[13px] tracking-tight text-stone-900 truncate group-hover:text-[#3D5238]">
                    {profile?.displayName || (user.user_metadata?.full_name || user.user_metadata?.name) || 'Pengguna'}
                  </p>
                  <p className="font-body font-normal text-[11px] text-stone-500 truncate leading-tight mt-0.5">
                    {user.email}
                  </p>
                </div>
                <span className="font-heading font-medium text-[10.5px] text-[#3D5238] px-2.5 py-0.5 rounded-full bg-[#EBF1EA]">
                  Profil
                </span>
              </Link>

              <button
                onClick={async () => {
                  setMobileMenuOpen(false);
                  await logout();
                  router.push('/');
                }}
                className="w-full py-2 px-3 font-body font-medium text-xs text-red-600 hover:bg-red-50 rounded-xl transition-colors flex items-center justify-center gap-1.5"
              >
                <LogOut size={14} />
                <span>Keluar dari Akun</span>
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                href="/login"
                onClick={() => setMobileMenuOpen(false)}
                className="flex-1 py-2.5 text-center font-heading font-semibold text-xs tracking-tight bg-[#3D5238] hover:bg-[#2F402B] text-white rounded-xl transition-colors shadow-xs"
              >
                Masuk
              </Link>
              <Link
                href="/register"
                onClick={() => setMobileMenuOpen(false)}
                className="flex-1 py-2.5 text-center font-heading font-medium text-xs tracking-tight bg-[#FEFCF3] hover:bg-stone-50 border border-stone-200 text-stone-800 rounded-xl transition-colors"
              >
                Daftar
              </Link>
            </div>
          )}

          <div className="text-center font-body font-normal text-[11px] text-stone-400 tracking-wide">
            LOKA • Ada Apa di Jakarta?
          </div>
        </div>
      </aside>

      {/* Floating Quick Search Modal */}
      {showSearchModal && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 px-4 bg-stone-900/30 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl p-5 w-full max-w-xl shadow-2xl border border-stone-200">
            <div className="flex items-center justify-between pb-3 border-b border-stone-100">
              <span className="text-sm font-bold text-stone-900">Cari Tempat di Jakarta</span>
              <button
                onClick={() => setShowSearchModal(false)}
                className="p-1 rounded-full text-stone-400 hover:text-stone-700"
              >
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSearchSubmit} className="mt-4">
              <div className="relative">
                <input
                  type="text"
                  autoFocus
                  value={quickSearchInput}
                  onChange={(e) => setQuickSearchInput(e.target.value)}
                  placeholder="Ketik nama tempat, cafe, atau wilayah..."
                  className="w-full bg-[#FEFCF3] border border-stone-200 rounded-2xl px-4 py-3 pl-11 text-sm focus:outline-none focus:ring-2 focus:ring-[#3D5238]/30"
                />
                <Search size={18} className="absolute left-4 top-3.5 text-stone-400" />
              </div>

              <div className="mt-3">
                <p className="text-[11px] font-semibold text-stone-400 uppercase tracking-wider mb-2">
                  Coba cari:
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    'Cafe di Jakarta Selatan',
                    'Tebet Eco Park',
                    'Tempat makan murah',
                    'Pantjoran PIK',
                    'Museum estetik',
                    'Taman piknik',
                  ].map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => {
                        setShowSearchModal(false);
                        router.push(`/explore?q=${encodeURIComponent(s)}`);
                      }}
                      className="text-xs bg-[#FEFCF3] hover:bg-[#F9DFDF] text-stone-700 px-3 py-1.5 rounded-full border border-stone-200/60 transition-colors"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
};
