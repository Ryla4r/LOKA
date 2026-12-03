import React, { useState, useEffect, useRef } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '../firebase/config';
import { seedInitialPlacesIfEmpty } from '../firebase/seed';
import { Place } from '../types';
import {
  askLokaAi,
  AiResponse,
  ConversationContext,
  createInitialConversationContext,
} from '../services/aiService';
import { loadLokaSmartConfig, LokaSmartConfig } from '../services/lokaSmartConfig';
import {
  Send,
  User as UserIcon,
  Star,
  MapPin,
  Eye,
  RefreshCw,
} from 'lucide-react';

interface ChatMessage {
  id: string;
  sender: 'user' | 'ai';
  text: string;
  matchedPlaces?: Place[];
  itineraryPlan?: AiResponse['itineraryPlan'];
  followUpSuggestions?: string[];
  timestamp: string;
}

const QUICK_PROMPTS = [
  'Cari cafe aesthetic di Jakarta Selatan',
  'Tempat makan murah di bawah 50 ribu',
  'Aku baru pertama kali ke Jakarta',
  'Apa yang dekat Monas?',
  'Ke Kota Tua naik apa?',
  'Buat itinerary Jakarta 1 hari budget 150 ribu',
];

function renderFormattedText(text: string): React.ReactNode {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={idx} className="font-semibold text-stone-900">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

export const AiPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const [places, setPlaces] = useState<Place[]>([]);
  const [smartConfig, setSmartConfig] = useState<LokaSmartConfig | undefined>(undefined);
  const [conversationContext, setConversationContext] = useState<ConversationContext>(
    createInitialConversationContext()
  );
  const [inputMessage, setInputMessage] = useState('');
  const [isThinking, setIsThinking] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const contextRef = useRef<ConversationContext>(conversationContext);

  useEffect(() => {
    contextRef.current = conversationContext;
  }, [conversationContext]);

  useEffect(() => {
    const fetchPlacesAndConfig = async () => {
      try {
        const [, loadedConfig] = await Promise.all([
          seedInitialPlacesIfEmpty(),
          loadLokaSmartConfig(),
        ]);
        setSmartConfig(loadedConfig);

        const snap = await getDocs(collection(db, 'places'));
        const list: Place[] = [];
        snap.forEach((d) => list.push({ id: d.id, ...(d.data() as Omit<Place, 'id'>) }));
        setPlaces(list);

        // Check if there's an initial query from URL
        const initialAsk = searchParams.get('ask');
        if (initialAsk) {
          handleTriggerQuery(initialAsk, list, loadedConfig);
        } else {
          // Welcome greeting
          setMessages([
            {
              id: 'welcome',
              sender: 'ai',
              text: 'Halo! Aku **LOKA Smart**, asisten panduan wisatamu di Jakarta. Tanyakan rekomendasi tempat sesuai budget, rute transportasi umum, tempat sekitar lokasi tertentu, perbandingan destinasi, atau minta dibuatkan itinerary harian.',
              timestamp: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
            },
          ]);
        }
      } catch (err) {
        console.error('Error fetching places for LOKA Smart:', err);
      }
    };

    fetchPlacesAndConfig();
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isThinking]);

  const handleTriggerQuery = async (
    queryText: string,
    placesPool: Place[] = places,
    configOverride: LokaSmartConfig | undefined = smartConfig
  ) => {
    if (!queryText.trim()) return;

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text: queryText.trim(),
      timestamp: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setIsThinking(true);

    try {
      const aiResult = await askLokaAi(
        queryText,
        placesPool,
        contextRef.current,
        configOverride
      );

      setConversationContext(aiResult.updatedContext);
      contextRef.current = aiResult.updatedContext;

      const aiMsg: ChatMessage = {
        id: `ai-${Date.now()}`,
        sender: 'ai',
        text: aiResult.message,
        matchedPlaces: aiResult.matchedPlaces,
        itineraryPlan: aiResult.itineraryPlan,
        followUpSuggestions: aiResult.followUpSuggestions,
        timestamp: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
      };

      setMessages((prev) => [...prev, aiMsg]);
    } catch (err) {
      console.error('LOKA Smart response error:', err);
      setMessages((prev) => [
        ...prev,
        {
          id: `ai-err-${Date.now()}`,
          sender: 'ai',
          text: 'LOKA Smart sedang mengalami kendala sementara saat membaca data. Kamu tetap bisa mencari tempat melalui menu Explore.',
          timestamp: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    } finally {
      setIsThinking(false);
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputMessage.trim() || isThinking) return;
    const txt = inputMessage;
    setInputMessage('');
    handleTriggerQuery(txt);
  };

  const handleResetChat = () => {
    const freshContext = createInitialConversationContext();
    setConversationContext(freshContext);
    contextRef.current = freshContext;
    setMessages([
      {
        id: 'welcome-reset',
        sender: 'ai',
        text: 'Percakapan dan konteks sesi telah direset. Mau cari rekomendasi tempat atau susun rencana jalan apa sekarang?',
        timestamp: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
      },
    ]);
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 h-[calc(100vh-140px)] min-h-[550px] flex flex-col">
      {/* Header */}
      <div className="bg-white rounded-3xl p-5 border border-[#EFE9DF] shadow-xs flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-[#F9DFDF] flex items-center justify-center text-[#3D5238] font-bold text-base shadow-xs">
            L
          </div>
          <div>
            <h1 className="text-base sm:text-lg font-bold text-stone-900 flex items-center gap-2">
              <span>LOKA AI</span>
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#EBF1EA] text-[#3D5238]">
                LOKA Smart Engine
              </span>
            </h1>
            <p className="text-xs text-stone-500">
              Asisten cerdas lokal berbasis database terkurasi LOKA Jakarta.
            </p>
          </div>
        </div>

        <button
          onClick={handleResetChat}
          className="text-stone-400 hover:text-stone-700 p-2 rounded-xl transition-colors"
          title="Reset Chat"
        >
          <RefreshCw size={16} />
        </button>
      </div>

      {/* Chat Messages Body */}
      <div className="flex-1 bg-white rounded-3xl p-4 sm:p-6 border border-stone-200/80 shadow-xs overflow-y-auto space-y-5 custom-scroll">
        {messages.map((msg) => {
          const isAi = msg.sender === 'ai';
          return (
            <div
              key={msg.id}
              className={`flex gap-3 max-w-3xl ${isAi ? '' : 'ml-auto flex-row-reverse'}`}
            >
              {/* Avatar */}
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 text-xs font-bold ${
                  isAi
                    ? 'bg-[#F9DFDF] text-[#3D5238]'
                    : 'bg-[#3D5238] text-white shadow-xs'
                }`}
              >
                {isAi ? 'L' : <UserIcon size={15} />}
              </div>

              {/* Message Bubble */}
              <div className="space-y-3 flex-1 min-w-0">
                <div
                  className={`p-4 rounded-2xl text-xs sm:text-sm leading-relaxed ${
                    isAi
                      ? 'bg-[#FEFCF3] border border-[#EFE9DF] text-stone-800'
                      : 'bg-[#3D5238] text-white ml-auto max-w-xl shadow-xs'
                  }`}
                >
                  <div className="whitespace-pre-line font-medium">
                    {isAi ? renderFormattedText(msg.text) : msg.text}
                  </div>
                  <span
                    className={`text-[10px] mt-2 block ${
                      isAi ? 'text-stone-400' : 'text-stone-200 text-right'
                    }`}
                  >
                    {msg.timestamp}
                  </span>
                </div>

                {/* Follow-up Suggestion Chips */}
                {isAi && msg.followUpSuggestions && msg.followUpSuggestions.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {msg.followUpSuggestions.map((suggestion, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => handleTriggerQuery(suggestion)}
                        disabled={isThinking}
                        className="text-[11px] font-medium bg-[#FEFCF3] hover:bg-[#F9DFDF]/50 text-[#3D5238] px-3 py-1.5 rounded-full border border-[#EFE9DF] transition-colors"
                      >
                        {suggestion}
                      </button>
                    ))}
                  </div>
                )}

                {/* Interactive Place Cards inside AI response */}
                {msg.matchedPlaces && msg.matchedPlaces.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    {msg.matchedPlaces.map((place) => (
                      <div
                        key={place.id}
                        className="bg-white rounded-2xl p-3 border border-[#EFE9DF] shadow-xs hover:shadow-md transition-shadow flex flex-col justify-between"
                      >
                        <div className="flex gap-3">
                          <img
                            src={place.photos[0] || 'https://images.unsplash.com/photo-1596422846543-75c6fc197f07?auto=format&fit=crop&w=200&q=80'}
                            alt={place.name}
                            className="w-18 h-18 rounded-xl object-cover shrink-0"
                          />
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between mb-0.5">
                              <span className="text-[10px] font-semibold px-2 py-0.2 bg-[#EBF1EA] text-[#3D5238] rounded-full">
                                {place.category}
                              </span>
                              <div className="flex items-center gap-0.5 text-xs font-bold text-amber-500">
                                <Star size={11} className="fill-amber-500" />
                                <span>{place.rating.toFixed(1)}</span>
                              </div>
                            </div>
                            <h4 className="text-xs font-bold text-stone-900 truncate">
                              {place.name}
                            </h4>
                            <p className="text-[11px] text-stone-500 truncate flex items-center gap-1 mt-0.5">
                              <MapPin size={10} className="text-[#3D5238]" />
                              {place.district}
                            </p>
                            <p className="text-[10px] text-stone-400 mt-1 font-medium truncate">
                              {place.priceEstimate || place.priceRange}
                            </p>
                          </div>
                        </div>

                        <div className="mt-2.5 pt-2 border-t border-stone-100 flex items-center justify-between">
                          <span className="text-[10px] text-stone-500 line-clamp-1 max-w-[130px]">
                            {place.openingHours ? place.openingHours.split('(')[0].trim() : 'Jam buka belum tercantum'}
                          </span>
                          <Link
                            to={`/place/${place.id}`}
                            className="text-xs font-semibold text-[#3D5238] hover:text-white bg-[#EBF1EA] hover:bg-[#3D5238] px-2.5 py-1 rounded-lg transition-colors flex items-center gap-1"
                          >
                            <Eye size={12} />
                            Lihat Tempat
                          </Link>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {isThinking && (
          <div className="flex gap-3 items-center">
            <div className="w-8 h-8 rounded-full bg-[#F9DFDF] text-[#3D5238] flex items-center justify-center shrink-0 text-xs font-bold">
              L
            </div>
            <div className="bg-[#FEFCF3] border border-[#EFE9DF] px-4 py-2.5 rounded-2xl flex items-center gap-2 text-xs text-stone-600 font-medium">
              <span className="w-1.5 h-1.5 rounded-full bg-[#3D5238] animate-pulse" />
              <span>LOKA Smart sedang menganalisis preferensi & data destinasi...</span>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Quick Prompts Carousel */}
      <div className="py-2.5 flex gap-1.5 overflow-x-auto no-scrollbar">
        {QUICK_PROMPTS.map((prompt, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => handleTriggerQuery(prompt)}
            className="shrink-0 text-[11px] font-medium bg-white hover:bg-[#F9DFDF]/50 text-stone-700 px-3 py-1.5 rounded-full border border-stone-200 transition-colors shadow-2xs"
          >
            {prompt}
          </button>
        ))}
      </div>

      {/* Input Message Form */}
      <form onSubmit={handleFormSubmit} className="relative mt-1">
        <input
          type="text"
          value={inputMessage}
          onChange={(e) => setInputMessage(e.target.value)}
          placeholder="Tanyakan ke LOKA AI (contoh: cafe aesthetic di Jaksel, ke Kota Tua naik apa)..."
          className="w-full bg-white border border-[#EFE9DF] rounded-2xl sm:rounded-full py-3.5 pl-5 pr-14 text-xs sm:text-sm text-stone-800 placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-[#3D5238]/30 shadow-xs"
        />
        <button
          type="submit"
          disabled={!inputMessage.trim() || isThinking}
          className="absolute right-2 top-2 p-2 rounded-xl sm:rounded-full bg-[#3D5238] hover:bg-[#32432E] text-white disabled:opacity-40 transition-colors shadow-xs"
        >
          <Send size={16} />
        </button>
      </form>
    </div>
  );
};
