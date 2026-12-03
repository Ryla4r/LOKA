'use client';

import React, { useEffect, useState } from 'react';
import {
  DEFAULT_LOKA_SMART_CONFIG,
  loadLokaSmartConfig,
  LokaSmartConfig,
  resetLokaSmartConfig,
  saveLokaSmartConfig,
  ScoringWeights,
  TransportMode,
} from '../../services/lokaSmartConfig';
import { CategoryType } from '../../types';
import {
  Plus,
  RotateCcw,
  Save,
  Search,
  Sliders,
  Trash2,
} from 'lucide-react';

interface LokaSmartConfigPanelProps {
  onToast: (msg: string) => void;
}

const WEIGHT_LABELS: Record<keyof ScoringWeights, { label: string; hint: string }> = {
  categoryMatch: { label: 'Kecocokan Kategori', hint: 'Prioritas utama jenis destinasi (Cafe, Taman, dll)' },
  preferenceMatch: { label: 'Kecocokan Preferensi', hint: 'Aesthetic, tenang, foto, keluarga, hidden gem' },
  budgetMatch: { label: 'Kecocokan Budget', hint: 'Kesesuaian batas anggaran & tarif masuk' },
  locationMatch: { label: 'Kecocokan Area/Wilayah', hint: 'Jakarta Selatan, Pusat, Blok M, Monas, dll' },
  transportMatch: { label: 'Akses Transportasi', hint: 'Kedekatan dengan stasiun MRT/KRL/TransJakarta' },
  keywordMatch: { label: 'Kecocokan Kata Kunci', hint: 'Kata spesifik dalam deskripsi & fasilitas' },
  popularityBonus: { label: 'Bonus Popularitas', hint: 'Rating LOKA, skor viral, dan keramahan pemula' },
};

const TEMPLATE_LABELS: Record<keyof LokaSmartConfig['responseTemplates'], string> = {
  recommendation: 'Rekomendasi Umum ({criteriaSummary})',
  budget_recommendation: 'Rekomendasi Budget ({budgetText}, {areaText})',
  area_exploration: 'Eksplorasi Area ({area})',
  newcomer_help: 'Bantuan Kunjungan Pertama',
  nearby: 'Destinasi Terdekat ({anchorName})',
  itinerary: 'Pembuat Itinerary ({areaText}, {budgetText})',
  no_results: 'Saat Hasil Tidak Ditemukan',
};

export const LokaSmartConfigPanel: React.FC<LokaSmartConfigPanelProps> = ({ onToast }) => {
  const [config, setConfig] = useState<LokaSmartConfig>(() =>
    structuredClone(DEFAULT_LOKA_SMART_CONFIG)
  );
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  // Synonym controls
  const [synSearch, setSynSearch] = useState('');
  const [newSynTerm, setNewSynTerm] = useState('');
  const [newSynTarget, setNewSynTarget] = useState('aesthetic');

  // New preference key control
  const [newPrefName, setNewPrefName] = useState('');
  const [newPrefKeywords, setNewPrefKeywords] = useState('');

  useEffect(() => {
    let active = true;
    loadLokaSmartConfig().then((loaded) => {
      if (active) {
        setConfig(structuredClone(loaded));
        setLoading(false);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      const saved = await saveLokaSmartConfig(config);
      setConfig(structuredClone(saved));
      onToast('Konfigurasi LOKA Smart berhasil disimpan & aktif di asisten.');
    } catch (err) {
      console.error('Failed to save LOKA Smart config:', err);
      onToast('Gagal menyimpan konfigurasi LOKA Smart. Periksa izin admin Anda.');
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    if (!confirmReset) {
      setConfirmReset(true);
      return;
    }
    setSaving(true);
    try {
      const fresh = await resetLokaSmartConfig();
      setConfig(structuredClone(fresh));
      setConfirmReset(false);
      onToast('Konfigurasi LOKA Smart dikembalikan ke pengaturan bawaan.');
    } catch (err) {
      console.error('Failed to reset config:', err);
      onToast('Gagal mereset konfigurasi LOKA Smart.');
    } finally {
      setSaving(false);
    }
  };

  const updateWeight = (key: keyof ScoringWeights, raw: string) => {
    const val = Math.max(0, Math.min(100, Number(raw) || 0));
    setConfig((prev) => ({
      ...prev,
      scoringWeights: {
        ...prev.scoringWeights,
        [key]: val,
      },
    }));
  };

  const handleAddSynonym = (e: React.FormEvent) => {
    e.preventDefault();
    const term = newSynTerm.trim().toLowerCase();
    const target = newSynTarget.trim().toLowerCase().replace(/\s+/g, '_');
    if (!term || !target) return;

    setConfig((prev) => ({
      ...prev,
      synonyms: {
        ...prev.synonyms,
        [term]: target,
      },
    }));
    setNewSynTerm('');
  };

  const handleRemoveSynonym = (term: string) => {
    setConfig((prev) => {
      const next = { ...prev.synonyms };
      delete next[term];
      return { ...prev, synonyms: next };
    });
  };

  const handleCategoryKeywordsChange = (cat: CategoryType, value: string) => {
    const list = value
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);
    setConfig((prev) => ({
      ...prev,
      categoryKeywords: {
        ...prev.categoryKeywords,
        [cat]: list,
      },
    }));
  };

  const handlePreferenceKeywordsChange = (prefKey: string, value: string) => {
    const list = value
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);
    setConfig((prev) => ({
      ...prev,
      preferenceKeywords: {
        ...prev.preferenceKeywords,
        [prefKey]: list,
      },
    }));
  };

  const handleAddPreference = (e: React.FormEvent) => {
    e.preventDefault();
    const key = newPrefName.trim().toLowerCase().replace(/\s+/g, '_');
    const kws = newPrefKeywords
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);
    if (!key || kws.length === 0) return;

    setConfig((prev) => ({
      ...prev,
      preferenceKeywords: {
        ...prev.preferenceKeywords,
        [key]: kws,
      },
    }));
    setNewPrefName('');
    setNewPrefKeywords('');
  };

  const handleTransportTagsChange = (mode: TransportMode, value: string) => {
    const list = value
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);
    setConfig((prev) => ({
      ...prev,
      transportationTags: {
        ...prev.transportationTags,
        [mode]: list,
      },
    }));
  };

  const handleTemplateChange = (
    key: keyof LokaSmartConfig['responseTemplates'],
    rawText: string
  ) => {
    const lines = rawText
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    setConfig((prev) => ({
      ...prev,
      responseTemplates: {
        ...prev.responseTemplates,
        [key]: lines.length > 0 ? lines : [''],
      },
    }));
  };

  const filteredSynonyms = Object.entries(config.synonyms)
    .filter(([term, target]) => {
      if (!synSearch.trim()) return true;
      const q = synSearch.toLowerCase();
      return term.includes(q) || target.includes(q);
    })
    .sort(([a], [b]) => a.localeCompare(b));

  if (loading) {
    return (
      <div className="bg-white rounded-3xl border border-stone-200/80 p-8 text-center text-xs text-stone-500">
        Memuat konfigurasi LOKA Smart Engine...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Action Bar */}
      <div className="bg-white rounded-3xl border border-stone-200/80 shadow-xs p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-2xl bg-[#EBF1EA] flex items-center justify-center text-[#3D5238] shrink-0">
            <Sliders size={18} />
          </div>
          <div>
            <h2 className="text-base font-bold text-stone-900">
              Konfigurasi Mesin Lokal LOKA Smart
            </h2>
            <p className="text-xs text-stone-500 mt-0.5 leading-relaxed">
              Kelola kamus sinonim, kata kunci kategori, preferensi wisata, tag transportasi, bobot skor, dan template respons secara langsung tanpa API eksternal.
            </p>
            {config.updatedAt && (
              <p className="text-[11px] text-stone-400 mt-1">
                Terakhir diperbarui: {new Date(config.updatedAt).toLocaleString('id-ID')}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleReset}
            onMouseLeave={() => setConfirmReset(false)}
            disabled={saving}
            className={`px-4 py-2.5 rounded-xl text-xs font-semibold border transition-colors flex items-center gap-1.5 ${
              confirmReset
                ? 'bg-red-50 border-red-200 text-red-700 hover:bg-red-100'
                : 'bg-stone-100 border-stone-200 text-stone-700 hover:bg-stone-200'
            }`}
          >
            <RotateCcw size={14} />
            {confirmReset ? 'Klik Lagi untuk Reset' : 'Reset Default'}
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="px-5 py-2.5 rounded-xl bg-[#3D5238] hover:bg-[#2D3E2A] text-white text-xs font-bold transition-colors flex items-center gap-1.5 shadow-xs disabled:opacity-60"
          >
            <Save size={14} />
            {saving ? 'Menyimpan...' : 'Simpan Konfigurasi'}
          </button>
        </div>
      </div>

      {/* 1. Scoring Weights */}
      <div className="bg-white rounded-3xl border border-stone-200/80 shadow-xs p-6 space-y-4">
        <div>
          <h3 className="text-sm font-bold text-stone-900">Bobot Algoritma Penilaian Destinasi</h3>
          <p className="text-xs text-stone-500 mt-0.5">
            Menentukan prioritas peringkat tempat saat pengguna mencari rekomendasi (0 - 100).
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {(Object.keys(WEIGHT_LABELS) as (keyof ScoringWeights)[]).map((key) => (
            <div key={key} className="p-3.5 rounded-2xl bg-[#FEFCF3] border border-stone-200/80 space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-stone-800">{WEIGHT_LABELS[key].label}</label>
                <span className="text-xs font-bold text-[#3D5238]">{config.scoringWeights[key]}</span>
              </div>
              <input
                type="number"
                min={0}
                max={100}
                value={config.scoringWeights[key]}
                onChange={(e) => updateWeight(key, e.target.value)}
                className="w-full bg-white border border-stone-200 rounded-xl px-3 py-1.5 text-xs font-semibold text-stone-900 focus:outline-none focus:border-[#3D5238]"
              />
              <p className="text-[11px] text-stone-500 leading-snug">{WEIGHT_LABELS[key].hint}</p>
            </div>
          ))}
        </div>
      </div>

      {/* 2. Synonyms Dictionary */}
      <div className="bg-white rounded-3xl border border-stone-200/80 shadow-xs p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-stone-900">
              Kamus Sinonim Bahasa Indonesia ({Object.keys(config.synonyms).length} entri)
            </h3>
            <p className="text-xs text-stone-500 mt-0.5">
              Memetakan kata sehari-hari pengguna ke tag standar mesin LOKA Smart.
            </p>
          </div>
          <div className="relative w-full sm:w-64">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
            <input
              type="text"
              value={synSearch}
              onChange={(e) => setSynSearch(e.target.value)}
              placeholder="Cari sinonim atau tag..."
              className="w-full bg-[#FEFCF3] border border-stone-200 rounded-xl pl-8 pr-3 py-2 text-xs text-stone-800 focus:outline-none focus:border-[#3D5238]"
            />
          </div>
        </div>

        <form onSubmit={handleAddSynonym} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
          <input
            type="text"
            value={newSynTerm}
            onChange={(e) => setNewSynTerm(e.target.value)}
            placeholder="Kata pengguna (misal: syahdu)"
            className="sm:col-span-5 bg-[#FEFCF3] border border-stone-200 rounded-xl px-3 py-2 text-xs font-medium focus:outline-none focus:border-[#3D5238]"
          />
          <input
            type="text"
            value={newSynTarget}
            onChange={(e) => setNewSynTarget(e.target.value)}
            placeholder="Tag kanonik (misal: quiet, aesthetic, budget_low)"
            className="sm:col-span-5 bg-[#FEFCF3] border border-stone-200 rounded-xl px-3 py-2 text-xs font-medium focus:outline-none focus:border-[#3D5238]"
          />
          <button
            type="submit"
            className="sm:col-span-2 px-4 py-2 rounded-xl bg-[#3D5238] hover:bg-[#2D3E2A] text-white text-xs font-bold flex items-center justify-center gap-1 transition-colors"
          >
            <Plus size={14} />
            Tambah
          </button>
        </form>

        <div className="max-h-60 overflow-y-auto border border-stone-200/80 rounded-2xl divide-y divide-stone-100">
          {filteredSynonyms.map(([term, target]) => (
            <div
              key={term}
              className="flex items-center justify-between px-4 py-2 text-xs hover:bg-stone-50"
            >
              <div className="flex items-center gap-2 min-w-0">
                <span className="font-semibold text-stone-900 truncate">{term}</span>
                <span className="text-stone-400">→</span>
                <span className="px-2 py-0.5 rounded-lg bg-[#EBF1EA] text-[#3D5238] font-semibold">
                  {target}
                </span>
              </div>
              <button
                type="button"
                onClick={() => handleRemoveSynonym(term)}
                className="p-1 rounded-lg text-stone-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                title="Hapus sinonim"
              >
                <Trash2 size={13} />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* 3. Category Keywords & Transportation Tags */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-3xl border border-stone-200/80 shadow-xs p-6 space-y-4">
          <div>
            <h3 className="text-sm font-bold text-stone-900">Kata Kunci Kategori</h3>
            <p className="text-xs text-stone-500 mt-0.5">Pisahkan setiap kata kunci dengan koma.</p>
          </div>
          <div className="space-y-3">
            {(Object.keys(config.categoryKeywords) as CategoryType[]).map((cat) => (
              <div key={cat} className="space-y-1">
                <label className="text-xs font-bold text-stone-700">{cat}</label>
                <input
                  type="text"
                  value={(config.categoryKeywords[cat] || []).join(', ')}
                  onChange={(e) => handleCategoryKeywordsChange(cat, e.target.value)}
                  className="w-full bg-[#FEFCF3] border border-stone-200 rounded-xl px-3 py-2 text-xs text-stone-800 focus:outline-none focus:border-[#3D5238]"
                />
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-6">
          <div className="bg-white rounded-3xl border border-stone-200/80 shadow-xs p-6 space-y-4">
            <div>
              <h3 className="text-sm font-bold text-stone-900">Tag Moda Transportasi</h3>
              <p className="text-xs text-stone-500 mt-0.5">
                Kata kunci untuk mendeteksi kebutuhan MRT, KRL, TransJakarta, LRT, atau jalan kaki.
              </p>
            </div>
            <div className="space-y-3">
              {(Object.keys(config.transportationTags) as TransportMode[]).map((mode) => (
                <div key={mode} className="space-y-1">
                  <label className="text-xs font-bold text-stone-700">{mode}</label>
                  <input
                    type="text"
                    value={(config.transportationTags[mode] || []).join(', ')}
                    onChange={(e) => handleTransportTagsChange(mode, e.target.value)}
                    className="w-full bg-[#FEFCF3] border border-stone-200 rounded-xl px-3 py-2 text-xs text-stone-800 focus:outline-none focus:border-[#3D5238]"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Travel Preferences */}
          <div className="bg-white rounded-3xl border border-stone-200/80 shadow-xs p-6 space-y-4">
            <div>
              <h3 className="text-sm font-bold text-stone-900">Preferensi Wisata & Suasana</h3>
              <p className="text-xs text-stone-500 mt-0.5">
                Kata kunci pencocokan suasana pada deskripsi, tag, dan fasilitas tempat.
              </p>
            </div>

            <form onSubmit={handleAddPreference} className="grid grid-cols-1 sm:grid-cols-12 gap-2">
              <input
                type="text"
                value={newPrefName}
                onChange={(e) => setNewPrefName(e.target.value)}
                placeholder="Nama tag (misal: romantis)"
                className="sm:col-span-4 bg-[#FEFCF3] border border-stone-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-[#3D5238]"
              />
              <input
                type="text"
                value={newPrefKeywords}
                onChange={(e) => setNewPrefKeywords(e.target.value)}
                placeholder="Kata kunci (koma)"
                className="sm:col-span-6 bg-[#FEFCF3] border border-stone-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-[#3D5238]"
              />
              <button
                type="submit"
                className="sm:col-span-2 px-3 py-2 rounded-xl bg-stone-900 text-white text-xs font-bold hover:bg-stone-800 transition-colors"
              >
                Tambah
              </button>
            </form>

            <div className="max-h-72 overflow-y-auto space-y-2.5 pr-1">
              {Object.entries(config.preferenceKeywords).map(([prefKey, kws]) => (
                <div key={prefKey} className="space-y-1">
                  <label className="text-xs font-bold text-stone-700">{prefKey}</label>
                  <input
                    type="text"
                    value={kws.join(', ')}
                    onChange={(e) => handlePreferenceKeywordsChange(prefKey, e.target.value)}
                    className="w-full bg-[#FEFCF3] border border-stone-200 rounded-xl px-3 py-2 text-xs text-stone-800 focus:outline-none focus:border-[#3D5238]"
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* 4. Response Templates */}
      <div className="bg-white rounded-3xl border border-stone-200/80 shadow-xs p-6 space-y-4">
        <div>
          <h3 className="text-sm font-bold text-stone-900">Template Respons LOKA Smart</h3>
          <p className="text-xs text-stone-500 mt-0.5">
            Satu baris mewakili satu variasi kalimat pembuka yang dipilih secara deterministik.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {(Object.keys(TEMPLATE_LABELS) as (keyof LokaSmartConfig['responseTemplates'])[]).map(
            (key) => (
              <div key={key} className="space-y-1.5">
                <label className="text-xs font-bold text-stone-700">{TEMPLATE_LABELS[key]}</label>
                <textarea
                  rows={3}
                  value={(config.responseTemplates[key] || []).join('\n')}
                  onChange={(e) => handleTemplateChange(key, e.target.value)}
                  className="w-full bg-[#FEFCF3] border border-stone-200 rounded-xl px-3 py-2 text-xs text-stone-800 leading-relaxed focus:outline-none focus:border-[#3D5238]"
                />
              </div>
            )
          )}
        </div>
      </div>
    </div>
  );
};
