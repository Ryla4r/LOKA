import React from 'react';
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
} from 'react-router-dom';

import { AuthProvider } from './context/AuthContext';
import { FavoritesProvider } from './context/FavoritesContext';

import { Navbar } from './components/layout/Navbar';
import { Footer } from './components/layout/Footer';

import { HomePage } from './pages/HomePage';
import { ExplorePage } from './pages/ExplorePage';
import { MapPage } from './pages/MapPage';
import { PlaceDetailPage } from './pages/PlaceDetailPage';
import { AiPage } from './pages/AiPage';
import { ItineraryPage } from './pages/ItineraryPage';
import { FavoritesPage } from './pages/FavoritesPage';
import { ProfilePage } from './pages/ProfilePage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';

import { AdminDashboard } from './pages/AdminDashboard';
import { TransportPage } from './pages/TransportPage';
import { NearbyPage } from './pages/NearbyPage';
import { BudgetCalculatorPage } from './pages/BudgetCalculatorPage';
import { AreaGuidePage } from './pages/AreaGuidePage';
import { ComparePage } from './pages/ComparePage';
import { CommunityPage } from './pages/CommunityPage';

import { ProtectedRoute } from './components/common/ProtectedRoute';

export default function App() {
  return (
    <Router>
      <AuthProvider>
        <FavoritesProvider>
          <div className="min-h-screen flex flex-col bg-[#FEFCF3] text-stone-800 antialiased">
            <Navbar />

            <main className="flex-1">
              <Routes>

                {/* ================================
                    PUBLIC ROUTES
                ================================= */}

                <Route
                  path="/"
                  element={<HomePage />}
                />

                {/* 
                  EXPLORE SEKARANG MENGGUNAKAN
                  ExplorePage.dynamic.tsx
                */}
                <Route
                  path="/explore"
                  element={<ExplorePage />}
                />

                <Route
                  path="/map"
                  element={<MapPage />}
                />

                <Route
                  path="/place/:id"
                  element={<PlaceDetailPage />}
                />

                <Route
                  path="/transport"
                  element={<TransportPage />}
                />

                <Route
                  path="/nearby"
                  element={<NearbyPage />}
                />

                <Route
                  path="/budget"
                  element={<BudgetCalculatorPage />}
                />

                <Route
                  path="/areas"
                  element={<AreaGuidePage />}
                />

                <Route
                  path="/compare"
                  element={<ComparePage />}
                />

                <Route
                  path="/community"
                  element={<CommunityPage />}
                />

                <Route
                  path="/ai"
                  element={<AiPage />}
                />

                <Route
                  path="/itinerary"
                  element={<ItineraryPage />}
                />

                <Route
                  path="/favorites"
                  element={<FavoritesPage />}
                />

                <Route
                  path="/login"
                  element={<LoginPage />}
                />

                <Route
                  path="/register"
                  element={<RegisterPage />}
                />

                {/* ================================
                    MEMBER ROUTES
                ================================= */}

                <Route
                  path="/profile"
                  element={
                    <ProtectedRoute>
                      <ProfilePage />
                    </ProtectedRoute>
                  }
                />

                {/* ================================
                    ADMIN ROUTES
                ================================= */}

                <Route
                  path="/admin"
                  element={
                    <ProtectedRoute requireAdmin>
                      <AdminDashboard />
                    </ProtectedRoute>
                  }
                />

                <Route
                  path="/admin/places"
                  element={
                    <ProtectedRoute requireAdmin>
                      <AdminDashboard />
                    </ProtectedRoute>
                  }
                />

                <Route
                  path="/admin/users"
                  element={
                    <ProtectedRoute requireAdmin>
                      <AdminDashboard />
                    </ProtectedRoute>
                  }
                />

                <Route
                  path="/admin/reviews"
                  element={
                    <ProtectedRoute requireAdmin>
                      <AdminDashboard />
                    </ProtectedRoute>
                  }
                />

                {/* ================================
                    FALLBACK
                ================================= */}

                <Route
                  path="*"
                  element={
                    <Navigate
                      to="/"
                      replace
                    />
                  }
                />

              </Routes>
            </main>

            <Footer />
          </div>
        </FavoritesProvider>
      </AuthProvider>
    </Router>
  );
}