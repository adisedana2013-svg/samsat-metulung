import React, { useState, useMemo, useEffect } from 'react';
import {
  SamsatDailyEntry,
  MonevProblemItem,
  MonevStrategyItem,
  MonevReportData,
} from '../types';
import {
  formatRupiah,
  formatNumber,
  formatDateIndonesian,
  getMonthName,
} from '../utils/formatters';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  ReferenceLine,
} from 'recharts';
import {
  X,
  Printer,
  ClipboardCheck,
  FileText,
  BarChart3,
  AlertTriangle,
  Target,
  Plus,
  Trash2,
  RotateCcw,
  Edit3,
  Eye,
  Camera,
  Calendar,
} from 'lucide-react';

interface MonthlyMonevModalProps {
  isOpen: boolean;
  onClose: () => void;
  entries: SamsatDailyEntry[];
  selectedMonth: string;
  setSelectedMonth: (month: string) => void;
}

const MONEV_STORAGE_KEY = 'samsat_monev_reports_v1';
const DEFAULT_TARGET_RP = 200000000;

export const MonthlyMonevModal: React.FC<MonthlyMonevModalProps> = ({
  isOpen,
  onClose,
  entries,
  selectedMonth,
  setSelectedMonth,
}) => {
  const availableMonths = useMemo(() => {
    const months = new Set<string>();
    entries.forEach((e) => {
      if (e.tanggal && e.tanggal.length >= 7) {
        months.add(e.tanggal.substring(0, 7));
      }
    });
    return Array.from(months).sort().reverse();
  }, [entries]);

  const activeMonth =
    selectedMonth || (availableMonths.length > 0 ? availableMonths[0] : '2026-07');

  const [isEditMode, setIsEditMode] = useState(false);
  const [includePhotos, setIncludePhotos] = useState(true);

  const [savedReports, setSavedReports] = useState<Record<string, MonevReportData>>(() => {
    try {
      const raw = localStorage.getItem(MONEV_STORAGE_KEY);
      if (raw) {
        return JSON.parse(raw);
      }
    } catch (e) {
      console.error('Failed to load monev reports from localStorage', e);
    }
    return {};
  });

  useEffect(() => {
    try {
      localStorage.setItem(MONEV_STORAGE_KEY, JSON.stringify(savedReports));
    } catch (e) {
      console.error('Failed to save monev reports to localStorage', e);
    }
  }, [savedReports]);

  // Filter entries for activeMonth
  const monthlyEntries = useMemo(() => {
    return entries
      .filter((e) => e.tanggal.startsWith(activeMonth))
      .sort((a, b) => a.tanggal.localeCompare(b.tanggal));
  }, [entries, activeMonth]);

  // Per-village summary for activeMonth
  const villageSummaryList = useMemo(() => {
    const map = new Map<
      string,
      {
        frekuensi: number;
        bangliUnit: number;
        bangliRp: number;
        luarUnit: number;
        luarRp: number;
      }
    >();

    monthlyEntries.forEach((entry) => {
      const existing = map.get(entry.kantorDesa) || {
        frekuensi: 0,
        bangliUnit: 0,
        bangliRp: 0,
        luarUnit: 0,
        luarRp: 0,
      };
      map.set(entry.kantorDesa, {
        frekuensi: existing.frekuensi + 1,
        bangliUnit: existing.bangliUnit + entry.realisasiBangliNopol,
        bangliRp: existing.bangliRp + entry.realisasiBangliRp,
        luarUnit: existing.luarUnit + entry.realisasiLuarNopol,
        luarRp: existing.luarRp + entry.realisasiLuarRp,
      });
    });

    return Array.from(map.entries())
      .map(([kantorDesa, d]) => ({
        kantorDesa,
        frekuensi: d.frekuensi,
        bangliUnit: d.bangliUnit,
        bangliRp: d.bangliRp,
        luarUnit: d.luarUnit,
        luarRp: d.luarRp,
        totalUnit: d.bangliUnit + d.luarUnit,
        totalRp: d.bangliRp + d.luarRp,
      }))
      .sort((a, b) => b.totalRp - a.totalRp);
  }, [monthlyEntries]);

  const monthTotals = useMemo(() => {
    return villageSummaryList.reduce(
      (acc, curr) => ({
        frekuensi: acc.frekuensi + curr.frekuensi,
        bangliUnit: acc.bangliUnit + curr.bangliUnit,
        bangliRp: acc.bangliRp + curr.bangliRp,
        luarUnit: acc.luarUnit + curr.luarUnit,
        luarRp: acc.luarRp + curr.luarRp,
        totalUnit: acc.totalUnit + curr.totalUnit,
        totalRp: acc.totalRp + curr.totalRp,
      }),
      {
        frekuensi: 0,
        bangliUnit: 0,
        bangliRp: 0,
        luarUnit: 0,
        luarRp: 0,
        totalUnit: 0,
        totalRp: 0,
      }
    );
  }, [villageSummaryList]);

  // All months trend summary (ascending chronological)
  const monthlyTrendList = useMemo(() => {
    const map = new Map<
      string,
      { bangliUnit: number; bangliRp: number; luarUnit: number; luarRp: number; lokasi: number }
    >();
    entries.forEach((e) => {
      const mKey = e.tanggal.substring(0, 7);
      const ex = map.get(mKey) || {
        bangliUnit: 0,
        bangliRp: 0,
        luarUnit: 0,
        luarRp: 0,
        lokasi: 0,
      };
      map.set(mKey, {
        bangliUnit: ex.bangliUnit + e.realisasiBangliNopol,
        bangliRp: ex.bangliRp + e.realisasiBangliRp,
        luarUnit: ex.luarUnit + e.realisasiLuarNopol,
        luarRp: ex.luarRp + e.realisasiLuarRp,
        lokasi: ex.lokasi + 1,
      });
    });

    return Array.from(map.entries())
      .map(([monthKey, v]) => {
        const totalUnit = v.bangliUnit + v.luarUnit;
        const totalRp = v.bangliRp + v.luarRp;
        return {
          monthKey,
          monthName: getMonthName(monthKey),
          shortMonth: getMonthName(monthKey).split(' ')[0].substring(0, 3) + ' ' + monthKey.substring(2, 4),
          lokasi: v.lokasi,
          bangliUnit: v.bangliUnit,
          bangliRp: v.bangliRp,
          luarUnit: v.luarUnit,
          luarRp: v.luarRp,
          totalUnit,
          totalRp,
        };
      })
      .sort((a, b) => a.monthKey.localeCompare(b.monthKey));
  }, [entries]);

  const prevMonthStats = useMemo(() => {
    const idx = monthlyTrendList.findIndex((m) => m.monthKey === activeMonth);
    if (idx > 0) return monthlyTrendList[idx - 1];
    return null;
  }, [monthlyTrendList, activeMonth]);

  const entriesWithPhotos = useMemo(() => {
    return monthlyEntries.filter(
      (e) => Array.isArray(e.fotoKegiatan) && e.fotoKegiatan.length > 0
    );
  }, [monthlyEntries]);

  const totalPhotoCount = useMemo(() => {
    return entriesWithPhotos.reduce((sum, e) => sum + (e.fotoKegiatan?.length || 0), 0);
  }, [entriesWithPhotos]);

  // Build auto-generated default MonevReportData for a month
  const buildDefaultReport = (targetRp: number): MonevReportData => {
    const monthLabel = getMonthName(activeMonth);
    const uniqueDates = new Set(monthlyEntries.map((e) => e.tanggal)).size;
    const bangliUnitPct =
      monthTotals.totalUnit > 0
        ? ((monthTotals.bangliUnit / monthTotals.totalUnit) * 100).toFixed(1)
        : '0';
    const luarUnitPct =
      monthTotals.totalUnit > 0
        ? ((monthTotals.luarUnit / monthTotals.totalUnit) * 100).toFixed(1)
        : '0';
    const bangliRpPct =
      monthTotals.totalRp > 0
        ? ((monthTotals.bangliRp / monthTotals.totalRp) * 100).toFixed(1)
        : '0';
    const capaianPct =
      targetRp > 0 ? ((monthTotals.totalRp / targetRp) * 100).toFixed(1) : '0';

    const topVillages = villageSummaryList.slice(0, 3);
    const topVillagesText =
      topVillages.length > 0
        ? topVillages
            .map(
              (v, i) =>
                `${i + 1}) ${v.kantorDesa} sebesar ${formatRupiah(v.totalRp)} (${formatNumber(v.totalUnit)} unit)`
            )
            .join('; ')
        : '-';

    const zeroVillages = villageSummaryList.filter((v) => v.totalUnit === 0);
    const avgPerLocation =
      monthlyEntries.length > 0
        ? Math.round(monthTotals.totalRp / monthlyEntries.length)
        : 0;

    let comparisonText = '';
    if (prevMonthStats) {
      const diffRp = monthTotals.totalRp - prevMonthStats.totalRp;
      const diffUnit = monthTotals.totalUnit - prevMonthStats.totalUnit;
      const pctChange =
        prevMonthStats.totalRp > 0
          ? ((diffRp / prevMonthStats.totalRp) * 100).toFixed(1)
          : '0';
      const direction = diffRp >= 0 ? 'mengalami peningkatan' : 'mengalami penurunan';
      comparisonText = `\n\nJika dibandingkan dengan bulan sebelumnya (${prevMonthStats.monthName}) dengan realisasi ${formatRupiah(prevMonthStats.totalRp)} (${formatNumber(prevMonthStats.totalUnit)} unit), capaian pada bulan ${monthLabel} ${direction} sebesar ${formatRupiah(Math.abs(diffRp))} (${diffRp >= 0 ? '+' : ''}${pctChange}%) dan selisih ${diffUnit >= 0 ? '+' : ''}${formatNumber(diffUnit)} unit kendaraan.`;
    }

    const uraianHasil =
      monthlyEntries.length === 0
        ? `Pada periode ${monthLabel}, belum tercatat pelaksanaan layanan Samsat Metulung Desa di Kabupaten Bangli.`
        : `Pelaksanaan layanan jemput bola Samsat Metulung Desa oleh UPTD Pelayanan Pajak Daerah Kabupaten Bangli pada bulan ${monthLabel} telah dilaksanakan sebanyak ${formatNumber(monthlyEntries.length)} kali kunjungan pelayanan pada ${formatNumber(villageSummaryList.length)} Kantor Desa dalam ${formatNumber(uniqueDates)} hari operasional efektif.\n\nSecara keseluruhan, realisasi penerimaan pajak kendaraan bermotor (PKB, SWDKLLJ, dan Administrasi) pada bulan ${monthLabel} mencapai ${formatRupiah(monthTotals.totalRp)} dengan total ${formatNumber(monthTotals.totalUnit)} unit kendaraan terlayani, atau rata-rata ${formatRupiah(avgPerLocation)} per lokasi pelayanan. Terhadap target bulanan sebesar ${formatRupiah(targetRp)}, capaian realisasi bulan ini tercatat sebesar ${capaianPct}%.\n\nBerdasarkan asal pendaftaran nomor polisi, pelayanan didominasi oleh kendaraan Nopol Bangli (DK..P*) sebanyak ${formatNumber(monthTotals.bangliUnit)} unit (${bangliUnitPct}%) dengan nilai realisasi ${formatRupiah(monthTotals.bangliRp)} (${bangliRpPct}% dari total penerimaan), sedangkan kendaraan Nopol Luar Bangli tercatat sebanyak ${formatNumber(monthTotals.luarUnit)} unit (${luarUnitPct}%) dengan realisasi ${formatRupiah(monthTotals.luarRp)}. Kontribusi penerimaan tertinggi pada bulan ini berasal dari: ${topVillagesText}.${zeroVillages.length > 0 ? ` Tercatat ${zeroVillages.length} lokasi desa tanpa transaksi (${zeroVillages.map((z) => z.kantorDesa).join(', ')}).` : ''}${comparisonText}`;

    const defaultProblems: MonevProblemItem[] = [
      ...(monthTotals.totalRp < targetRp
        ? [
            {
              id: 'prob-1',
              permasalahan: `Capaian realisasi bulan ${monthLabel} (${capaianPct}%) masih berada di bawah target bulanan (${formatRupiah(targetRp)}).`,
              dampak:
                'Perlu penguatan frekuensi kunjungan dan penjadwalan ulang ke desa-desa dengan potensi wajib pajak tinggi.',
            },
          ]
        : []),
      ...(zeroVillages.length > 0
        ? [
            {
              id: 'prob-zero',
              permasalahan: `Terdapat ${zeroVillages.length} Kantor Desa dengan realisasi nihil (${zeroVillages.map((v) => v.kantorDesa).join(', ')}).`,
              dampak:
                'Efektivitas jam layanan di lokasi belum optimal karena kurangnya informasi jadwal di tingkat banjar/desa.',
            },
          ]
        : []),
      {
        id: 'prob-2',
        permasalahan:
          'Kendala kestabilan jaringan internet/sinyal seluler di beberapa desa wilayah perbukitan dan dataran tinggi (Kecamatan Kintamani dan sekitarnya).',
        dampak:
          'Proses verifikasi data kendaraan dan cetak pengesahan STNK memerlukan waktu lebih lama saat jam padat antrean.',
      },
      {
        id: 'prob-3',
        permasalahan:
          'Masih ditemukannya wajib pajak yang membawa kendaraan tanpa kelengkapan dokumen asli (KTP pemilik sesuai STNK) atau kendaraan luar daerah yang belum balik nama.',
        dampak:
          'Sebagian wajib pajak harus menunda pembayaran atau diarahkan mengurus administrasi lanjutan ke Kantor Samsat Induk Bangli.',
      },
      {
        id: 'prob-4',
        permasalahan:
          'Sosialisasi jadwal kedatangan tim Samsat Metulung Desa terkadang belum menjangkau seluruh dusun/banjar sebelum hari pelayanan.',
        dampak:
          'Tingkat kehadiran wajib pajak pada jam awal pelayanan (pagi hari) belum merata antar desa.',
      },
    ];

    const defaultStrategies: MonevStrategyItem[] = [
      {
        id: 'strat-1',
        strategi:
          'Koordinasi intensif H-3 dengan Perbekel, Kepala Dusun/Kelian Banjar Dinas, dan Babinsa/Bhabinkamtibmas untuk penyebaran jadwal via grup WhatsApp desa dan pengumuman balai banjar.',
        targetOutput: 'Peningkatan jumlah wajib pajak hadir minimal +20% per titik desa',
        pic: 'Koordinator Samsat Metulung & Perangkat Desa',
        jadwal: 'Minggu I – IV Bulan Berjalan',
      },
      {
        id: 'strat-2',
        strategi:
          'Prioritas penjadwalan dan penambahan durasi layanan pada desa dengan potensi penerimaan tertinggi serta evaluasi titik desa yang berpotensi namun belum optimal.',
        targetOutput: 'Optimalisasi realisasi menuju target bulanan 100%',
        pic: 'UPTD Pelayanan Pajak Daerah Kab. Bangli',
        jadwal: 'Evaluasi Mingguan & Penyusunan Jadwal Bulanan',
      },
      {
        id: 'strat-3',
        strategi:
          'Penyediaan perangkat penguat sinyal / multi-provider modem (cadangan SIM card berbeda operator) bagi tim lapangan yang bertugas di wilayah blank spot.',
        targetOutput: 'Waktu proses transaksi tetap stabil < 5 menit per wajib pajak',
        pic: 'Tim Teknis & Petugas Lapangan Samsat',
        jadwal: 'Segera / Berkelanjutan',
      },
      {
        id: 'strat-4',
        strategi:
          'Edukasi langsung kepada masyarakat terkait persyaratan pengesahan STNK (KTP asli/e-KTP, STNK) serta program keringanan/balik nama untuk kendaraan Nopol Luar Bangli yang berdomisili di Bangli.',
        targetOutput: 'Penurunan transaksi tertunda dan peningkatan kepatuhan pajak',
        pic: 'Petugas Pelayanan & Sosialisasi UPTD',
        jadwal: 'Setiap Hari Pelaksanaan Layanan Desa',
      },
    ];

    const [yyyy, mm] = activeMonth.split('-');
    const todayStr = new Date().toISOString().substring(0, 10);

    return {
      nomorLaporan: `973 / ${mm || '07'} / MONEV-SMD / UPTD-BGL / ${yyyy || '2026'}`,
      tanggalLaporan: todayStr,
      uraianHasil,
      targetBulananRp: targetRp,
      problems: defaultProblems,
      strategies: defaultStrategies,
      kepalaUptd: 'Kepala UPTD Pelayanan Pajak Daerah Kab. Bangli',
      nipKepala: 'NIP. 19780512 200501 1 008',
      koordinator: monthlyEntries[0]?.petugas || 'Sang Nyoman Wiramajaya',
      nipKoordinator: 'Koordinator Lapangan Samsat Metulung Desa',
    };
  };

  // Resolve current report data (saved or freshly generated)
  const currentReport: MonevReportData = useMemo(() => {
    if (savedReports[activeMonth]) {
      return savedReports[activeMonth];
    }
    return buildDefaultReport(DEFAULT_TARGET_RP);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [savedReports, activeMonth, monthlyEntries.length, monthTotals.totalRp]);

  const updateCurrentReport = (updater: (prev: MonevReportData) => MonevReportData) => {
    setSavedReports((prev) => {
      const base = prev[activeMonth] || buildDefaultReport(DEFAULT_TARGET_RP);
      return {
        ...prev,
        [activeMonth]: updater(base),
      };
    });
  };

  const handleResetToAuto = () => {
    const fresh = buildDefaultReport(currentReport.targetBulananRp || DEFAULT_TARGET_RP);
    setSavedReports((prev) => ({
      ...prev,
      [activeMonth]: fresh,
    }));
  };

  const handleAddProblem = () => {
    updateCurrentReport((prev) => ({
      ...prev,
      problems: [
        ...prev.problems,
        {
          id: 'prob-' + Date.now(),
          permasalahan: '',
          dampak: '',
        },
      ],
    }));
  };

  const handleUpdateProblem = (
    id: string,
    field: 'permasalahan' | 'dampak',
    value: string
  ) => {
    updateCurrentReport((prev) => ({
      ...prev,
      problems: prev.problems.map((p) => (p.id === id ? { ...p, [field]: value } : p)),
    }));
  };

  const handleRemoveProblem = (id: string) => {
    updateCurrentReport((prev) => ({
      ...prev,
      problems: prev.problems.filter((p) => p.id !== id),
    }));
  };

  const handleAddStrategy = () => {
    updateCurrentReport((prev) => ({
      ...prev,
      strategies: [
        ...prev.strategies,
        {
          id: 'strat-' + Date.now(),
          strategi: '',
          targetOutput: '',
          pic: '',
          jadwal: '',
        },
      ],
    }));
  };

  const handleUpdateStrategy = (
    id: string,
    field: keyof Omit<MonevStrategyItem, 'id'>,
    value: string
  ) => {
    updateCurrentReport((prev) => ({
      ...prev,
      strategies: prev.strategies.map((s) => (s.id === id ? { ...s, [field]: value } : s)),
    }));
  };

  const handleRemoveStrategy = (id: string) => {
    updateCurrentReport((prev) => ({
      ...prev,
      strategies: prev.strategies.filter((s) => s.id !== id),
    }));
  };

  // Chart datasets
  const villageChartData = useMemo(() => {
    return villageSummaryList.slice(0, 12).map((v) => ({
      namaDesa: v.kantorDesa.replace('Kantor Desa ', ''),
      'Bangli (Rp)': v.bangliRp,
      'Luar Bangli (Rp)': v.luarRp,
      totalRp: v.totalRp,
    }));
  }, [villageSummaryList]);

  const pieChartData = useMemo(() => {
    return [
      { name: 'Nopol Bangli (DK..P*)', value: monthTotals.bangliUnit, color: '#0284c7' },
      { name: 'Nopol Luar Bangli', value: monthTotals.luarUnit, color: '#f59e0b' },
    ];
  }, [monthTotals]);

  const capaianTargetPct =
    currentReport.targetBulananRp > 0
      ? ((monthTotals.totalRp / currentReport.targetBulananRp) * 100).toFixed(1)
      : '0';

  const handlePrint = () => {
    setIsEditMode(false);
    setTimeout(() => {
      window.print();
    }, 120);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-950/80 backdrop-blur-xs overflow-y-auto print:p-0 print:bg-white print:static">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-300 w-full max-w-6xl my-4 overflow-hidden flex flex-col max-h-[94vh] print:max-h-none print:shadow-none print:border-none print:my-0 print:rounded-none">
        
        {/* Top Modal Controls Toolbar (Hidden on Print) */}
        <div className="bg-slate-900 text-white px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 shrink-0 no-print border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400 shrink-0">
              <ClipboardCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-bold">
                Laporan Monitoring &amp; Evaluasi Bulanan
              </h3>
              <p className="text-[11px] text-slate-400">
                Samsat Metulung Desa Kabupaten Bangli &middot; Siap Cetak / Simpan PDF
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Month Picker */}
            <div className="flex items-center gap-1.5 bg-slate-800 px-2.5 py-1.5 rounded-lg border border-slate-700">
              <Calendar className="w-3.5 h-3.5 text-amber-400" />
              <select
                value={activeMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="bg-transparent text-amber-300 font-bold text-xs focus:outline-hidden cursor-pointer"
              >
                {availableMonths.map((m) => (
                  <option key={m} value={m} className="bg-slate-900 text-white">
                    {getMonthName(m)}
                  </option>
                ))}
              </select>
            </div>

            {/* Toggle Edit / Preview */}
            <button
              type="button"
              onClick={() => setIsEditMode((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                isEditMode
                  ? 'bg-sky-600 hover:bg-sky-500 text-white border-sky-500'
                  : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700'
              }`}
            >
              {isEditMode ? (
                <>
                  <Eye className="w-3.5 h-3.5" />
                  <span>Lihat Pratinjau Dokumen</span>
                </>
              ) : (
                <>
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Edit Uraian &amp; Strategi</span>
                </>
              )}
            </button>

            {/* Reset Auto Content */}
            <button
              type="button"
              onClick={handleResetToAuto}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-colors cursor-pointer whitespace-nowrap"
              title="Generate ulang uraian, permasalahan, dan strategi berdasarkan data bulan ini"
            >
              <RotateCcw className="w-3.5 h-3.5 text-amber-400" />
              <span>Generate Ulang</span>
            </button>

            {/* Toggle Photos */}
            {entriesWithPhotos.length > 0 && (
              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 cursor-pointer select-none whitespace-nowrap">
                <input
                  type="checkbox"
                  checked={includePhotos}
                  onChange={(e) => setIncludePhotos(e.target.checked)}
                  className="accent-amber-500 w-3.5 h-3.5 cursor-pointer"
                />
                <Camera className="w-3.5 h-3.5 text-amber-400" />
                <span>Foto ({totalPhotoCount})</span>
              </label>
            )}

            {/* Print Button */}
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-bold bg-amber-500 hover:bg-amber-400 text-slate-950 transition-colors shadow-sm cursor-pointer whitespace-nowrap"
            >
              <Printer className="w-4 h-4" />
              <span>Cetak / Simpan PDF</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
              title="Tutup"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Document Body */}
        <div className="p-6 sm:p-10 overflow-y-auto bg-white text-slate-900 space-y-7 print:p-0 print:overflow-visible printable-area">
          
          {/* KOP / HEADER LAPORAN MONEV */}
          <div className="space-y-3">
            <div className="border-b-4 border-double border-slate-900 pb-3">
              <img
                src="/assets/aistudio/image_8d1e3cd1.png"
                alt="Kop Surat Pemerintah Provinsi Bali Badan Pendapatan Daerah UPTD Kabupaten Bangli"
                className="w-full max-w-4xl mx-auto h-auto object-contain block"
              />
            </div>
            <div className="text-center space-y-1 pt-1">
              <h1 className="text-base sm:text-xl font-black uppercase tracking-tight text-slate-950">
                LAPORAN MONITORING DAN EVALUASI
              </h1>
              <h2 className="text-sm sm:text-base font-bold uppercase text-slate-800">
                PELAKSANAAN SAMSAT METULUNG DESA DI KABUPATEN BANGLI
              </h2>
              <p className="text-xs font-semibold text-slate-700 pt-0.5">
                Periode: Bulan {getMonthName(activeMonth)}
              </p>
            </div>
          </div>

          {/* Document Metadata */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-slate-50 border border-slate-200 rounded-lg p-3.5 print:bg-white print:border-slate-400">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="font-semibold text-slate-600 w-32 shrink-0">Nomor Laporan</span>
                <span>:</span>
                {isEditMode ? (
                  <input
                    type="text"
                    value={currentReport.nomorLaporan}
                    onChange={(e) =>
                      updateCurrentReport((prev) => ({ ...prev, nomorLaporan: e.target.value }))
                    }
                    className="flex-1 px-2 py-1 bg-white border border-slate-300 rounded text-xs font-mono"
                  />
                ) : (
                  <span className="font-bold text-slate-900 font-mono">{currentReport.nomorLaporan}</span>
                )}
              </div>
              <div className="flex items-center gap-2">
                <span className="font-semibold text-slate-600 w-32 shrink-0">Tanggal Laporan</span>
                <span>:</span>
                {isEditMode ? (
                  <input
                    type="date"
                    value={currentReport.tanggalLaporan}
                    onChange={(e) =>
                      updateCurrentReport((prev) => ({ ...prev, tanggalLaporan: e.target.value }))
                    }
                    className="px-2 py-1 bg-white border border-slate-300 rounded text-xs"
                  />
                ) : (
                  <span className="font-semibold text-slate-900">
                    {formatDateIndonesian(currentReport.tanggalLaporan)}
                  </span>
                )}
              </div>
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="font-semibold text-slate-600 w-32 shrink-0">Target Bulanan</span>
                <span>:</span>
                {isEditMode ? (
                  <input
                    type="number"
                    min={0}
                    step={5000000}
                    value={currentReport.targetBulananRp}
                    onChange={(e) =>
                      updateCurrentReport((prev) => ({
                        ...prev,
                        targetBulananRp: Number(e.target.value) || 0,
                      }))
                    }
                    className="w-40 px-2 py-1 bg-white border border-slate-300 rounded text-xs font-bold tabular-nums"
                  />
                ) : (
                  <span className="font-bold text-slate-900 tabular-nums">
                    {formatRupiah(currentReport.targetBulananRp)}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2">
                <span className="font-semibold text-slate-600 w-32 shrink-0">Penyusun / Koord.</span>
                <span>:</span>
                <span className="font-semibold text-slate-900">{currentReport.koordinator}</span>
              </div>
            </div>
          </div>

          {/* SECTION I: URAIAN & PENJELASAN HASIL DAN REALISASI */}
          <section className="space-y-4">
            <div className="border-b-2 border-slate-900 pb-1.5 flex items-center justify-between">
              <h3 className="text-sm sm:text-base font-extrabold uppercase tracking-wide text-slate-900 flex items-center gap-2">
                <FileText className="w-4 h-4 text-amber-600 no-print" />
                <span>I. Uraian dan Penjelasan Hasil serta Realisasi</span>
              </h3>
            </div>

            {/* Key KPI Grid for the Month */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 print-avoid-break">
              <div className="border border-slate-300 rounded-lg p-3 bg-slate-50 print:bg-white">
                <span className="text-[11px] font-semibold text-slate-500 block">
                  Kantor Desa Terlayani
                </span>
                <span className="text-lg font-black text-slate-900 tabular-nums mt-0.5 block">
                  {formatNumber(villageSummaryList.length)} Desa
                </span>
                <span className="text-[10px] text-slate-500 tabular-nums">
                  {formatNumber(monthlyEntries.length)} kali kegiatan
                </span>
              </div>

              <div className="border border-slate-300 rounded-lg p-3 bg-slate-50 print:bg-white">
                <span className="text-[11px] font-semibold text-slate-500 block">
                  Total Kendaraan
                </span>
                <span className="text-lg font-black text-slate-900 tabular-nums mt-0.5 block">
                  {formatNumber(monthTotals.totalUnit)} Unit
                </span>
                <span className="text-[10px] text-slate-600 tabular-nums">
                  Bangli {formatNumber(monthTotals.bangliUnit)} &middot; Luar {formatNumber(monthTotals.luarUnit)}
                </span>
              </div>

              <div className="border border-slate-300 rounded-lg p-3 bg-emerald-50/70 print:bg-white">
                <span className="text-[11px] font-semibold text-emerald-800 block">
                  Total Realisasi (Rp)
                </span>
                <span className="text-lg font-black text-emerald-950 tabular-nums mt-0.5 block">
                  {formatRupiah(monthTotals.totalRp)}
                </span>
                <span className="text-[10px] text-emerald-800 tabular-nums">
                  Nopol Bangli {formatRupiah(monthTotals.bangliRp)}
                </span>
              </div>

              <div className="border border-slate-300 rounded-lg p-3 bg-amber-50/70 print:bg-white">
                <span className="text-[11px] font-semibold text-amber-900 block">
                  Capaian Target Bulanan
                </span>
                <span className="text-lg font-black text-amber-950 tabular-nums mt-0.5 block">
                  {capaianTargetPct}%
                </span>
                <span className="text-[10px] text-amber-800 tabular-nums">
                  Target {formatRupiah(currentReport.targetBulananRp)}
                </span>
              </div>
            </div>

            {/* Narrative Prose */}
            {isEditMode ? (
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700">
                  Uraian Hasil &amp; Penjelasan Realisasi (Dapat Diedit):
                </label>
                <textarea
                  rows={8}
                  value={currentReport.uraianHasil}
                  onChange={(e) =>
                    updateCurrentReport((prev) => ({ ...prev, uraianHasil: e.target.value }))
                  }
                  className="w-full p-3 text-xs leading-relaxed bg-white border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-amber-500"
                />
              </div>
            ) : (
              <div className="text-xs sm:text-[13px] leading-relaxed text-slate-800 space-y-3 text-justify">
                {currentReport.uraianHasil.split('\n\n').map((para, i) => (
                  <p key={i}>{para}</p>
                ))}
              </div>
            )}
          </section>

          {/* SECTION II: TABEL REALISASI BULANAN */}
          <section className="space-y-4">
            <div className="border-b-2 border-slate-900 pb-1.5">
              <h3 className="text-sm sm:text-base font-extrabold uppercase tracking-wide text-slate-900">
                II. Tabel Rekapitulasi Realisasi Bulanan
              </h3>
            </div>

            {/* Table 1: Per Kantor Desa */}
            <div className="space-y-2">
              <h4 className="text-xs font-bold text-slate-800">
                A. Rekapitulasi Penerimaan Pajak per Kantor Desa &mdash; {getMonthName(activeMonth)}
              </h4>
              <div className="overflow-x-auto print:overflow-visible">
                <table className="w-full text-[11px] border-collapse border border-slate-900 text-slate-900">
                  <thead>
                    <tr className="bg-slate-200 text-slate-900 font-bold text-center uppercase">
                      <th rowSpan={2} className="border border-slate-900 p-1.5 w-8">NO</th>
                      <th rowSpan={2} className="border border-slate-900 p-1.5 text-left min-w-[160px]">
                        KANTOR DESA
                      </th>
                      <th rowSpan={2} className="border border-slate-900 p-1.5 w-16">FREK.</th>
                      <th colSpan={2} className="border border-slate-900 p-1 bg-slate-300">
                        NOPOL BANGLI
                      </th>
                      <th colSpan={2} className="border border-slate-900 p-1 bg-slate-300">
                        NOPOL LUAR BANGLI
                      </th>
                      <th colSpan={2} className="border border-slate-900 p-1 bg-slate-200">
                        TOTAL REALISASI
                      </th>
                      <th rowSpan={2} className="border border-slate-900 p-1.5 w-16">KONTR.</th>
                    </tr>
                    <tr className="bg-slate-100 text-center font-semibold">
                      <th className="border border-slate-900 p-1">Unit</th>
                      <th className="border border-slate-900 p-1">Rp</th>
                      <th className="border border-slate-900 p-1">Unit</th>
                      <th className="border border-slate-900 p-1">Rp</th>
                      <th className="border border-slate-900 p-1">Unit</th>
                      <th className="border border-slate-900 p-1">Rp</th>
                    </tr>
                  </thead>
                  <tbody>
                    {villageSummaryList.length === 0 ? (
                      <tr>
                        <td colSpan={10} className="border border-slate-900 p-4 text-center text-slate-500">
                          Belum ada data transaksi pada bulan {getMonthName(activeMonth)}.
                        </td>
                      </tr>
                    ) : (
                      villageSummaryList.map((row, idx) => {
                        const pct =
                          monthTotals.totalRp > 0
                            ? ((row.totalRp / monthTotals.totalRp) * 100).toFixed(1)
                            : '0';
                        return (
                          <tr key={row.kantorDesa}>
                            <td className="border border-slate-900 p-1.5 text-center font-bold tabular-nums">
                              {idx + 1}
                            </td>
                            <td className="border border-slate-900 p-1.5 font-semibold">
                              {row.kantorDesa}
                            </td>
                            <td className="border border-slate-900 p-1.5 text-center tabular-nums">
                              {row.frekuensi}x
                            </td>
                            <td className="border border-slate-900 p-1.5 text-center tabular-nums">
                              {formatNumber(row.bangliUnit)}
                            </td>
                            <td className="border border-slate-900 p-1.5 text-right tabular-nums">
                              {formatRupiah(row.bangliRp)}
                            </td>
                            <td className="border border-slate-900 p-1.5 text-center tabular-nums">
                              {formatNumber(row.luarUnit)}
                            </td>
                            <td className="border border-slate-900 p-1.5 text-right tabular-nums">
                              {formatRupiah(row.luarRp)}
                            </td>
                            <td className="border border-slate-900 p-1.5 text-center font-bold tabular-nums">
                              {formatNumber(row.totalUnit)}
                            </td>
                            <td className="border border-slate-900 p-1.5 text-right font-bold tabular-nums">
                              {formatRupiah(row.totalRp)}
                            </td>
                            <td className="border border-slate-900 p-1.5 text-center tabular-nums">
                              {pct}%
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                  <tfoot>
                    <tr className="bg-slate-200 font-extrabold border-t-2 border-slate-900">
                      <td colSpan={2} className="border border-slate-900 p-2 text-center uppercase">
                        JUMLAH TOTAL
                      </td>
                      <td className="border border-slate-900 p-1.5 text-center tabular-nums">
                        {monthTotals.frekuensi}x
                      </td>
                      <td className="border border-slate-900 p-1.5 text-center tabular-nums">
                        {formatNumber(monthTotals.bangliUnit)}
                      </td>
                      <td className="border border-slate-900 p-1.5 text-right tabular-nums">
                        {formatRupiah(monthTotals.bangliRp)}
                      </td>
                      <td className="border border-slate-900 p-1.5 text-center tabular-nums">
                        {formatNumber(monthTotals.luarUnit)}
                      </td>
                      <td className="border border-slate-900 p-1.5 text-right tabular-nums">
                        {formatRupiah(monthTotals.luarRp)}
                      </td>
                      <td className="border border-slate-900 p-1.5 text-center tabular-nums">
                        {formatNumber(monthTotals.totalUnit)}
                      </td>
                      <td className="border border-slate-900 p-1.5 text-right tabular-nums">
                        {formatRupiah(monthTotals.totalRp)}
                      </td>
                      <td className="border border-slate-900 p-1.5 text-center tabular-nums">
                        100%
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>

            {/* Table 2: Perbandingan Kinerja Antar Bulan */}
            <div className="space-y-2 pt-2 print-avoid-break">
              <h4 className="text-xs font-bold text-slate-800">
                B. Perbandingan Kinerja Realisasi Antar Bulan
              </h4>
              <div className="overflow-x-auto print:overflow-visible">
                <table className="w-full text-[11px] border-collapse border border-slate-900 text-slate-900">
                  <thead>
                    <tr className="bg-slate-200 text-slate-900 font-bold text-center uppercase">
                      <th className="border border-slate-900 p-1.5 text-left">BULAN</th>
                      <th className="border border-slate-900 p-1.5">TITIK DESA</th>
                      <th className="border border-slate-900 p-1.5">BANGLI (UNIT)</th>
                      <th className="border border-slate-900 p-1.5">LUAR BANGLI (UNIT)</th>
                      <th className="border border-slate-900 p-1.5">TOTAL UNIT</th>
                      <th className="border border-slate-900 p-1.5">TOTAL REALISASI (RP)</th>
                      <th className="border border-slate-900 p-1.5">CAPAIAN TARGET</th>
                    </tr>
                  </thead>
                  <tbody>
                    {monthlyTrendList.map((m) => {
                      const isCurrent = m.monthKey === activeMonth;
                      const pct =
                        currentReport.targetBulananRp > 0
                          ? ((m.totalRp / currentReport.targetBulananRp) * 100).toFixed(1)
                          : '0';
                      return (
                        <tr
                          key={m.monthKey}
                          className={isCurrent ? 'bg-amber-100/80 font-bold' : ''}
                        >
                          <td className="border border-slate-900 p-1.5">
                            {m.monthName} {isCurrent ? '(Periode Laporan)' : ''}
                          </td>
                          <td className="border border-slate-900 p-1.5 text-center tabular-nums">
                            {m.lokasi} Lokasi
                          </td>
                          <td className="border border-slate-900 p-1.5 text-center tabular-nums">
                            {formatNumber(m.bangliUnit)}
                          </td>
                          <td className="border border-slate-900 p-1.5 text-center tabular-nums">
                            {formatNumber(m.luarUnit)}
                          </td>
                          <td className="border border-slate-900 p-1.5 text-center tabular-nums">
                            {formatNumber(m.totalUnit)}
                          </td>
                          <td className="border border-slate-900 p-1.5 text-right tabular-nums">
                            {formatRupiah(m.totalRp)}
                          </td>
                          <td className="border border-slate-900 p-1.5 text-center tabular-nums">
                            {pct}%
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </section>

          {/* SECTION III: GRAFIK BULANAN */}
          <section className="space-y-4">
            <div className="border-b-2 border-slate-900 pb-1.5">
              <h3 className="text-sm sm:text-base font-extrabold uppercase tracking-wide text-slate-900 flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-amber-600 no-print" />
                <span>III. Grafik Realisasi Bulanan</span>
              </h3>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 print:grid-cols-3">
              {/* Bar Chart: Realisasi per Desa Bulan Ini */}
              <div className="lg:col-span-2 print:col-span-2 border border-slate-300 rounded-lg p-3.5 bg-white print-avoid-break">
                <h4 className="text-xs font-bold text-slate-900 mb-1">
                  Realisasi Penerimaan per Kantor Desa &mdash; {getMonthName(activeMonth)}
                </h4>
                <p className="text-[10px] text-slate-500 mb-3">
                  Perbandingan penerimaan Nopol Bangli vs Nopol Luar Bangli (Rp)
                </p>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={villageChartData}
                      margin={{ top: 8, right: 10, left: 6, bottom: 28 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis
                        dataKey="namaDesa"
                        tick={{ fontSize: 9, fill: '#334155' }}
                        interval={0}
                        angle={-22}
                        textAnchor="end"
                      />
                      <YAxis
                        tick={{ fontSize: 9, fill: '#334155' }}
                        tickFormatter={(val) => `Rp ${(val / 1000000).toFixed(0)}Jt`}
                      />
                      <Tooltip
                        formatter={(value: any) => [formatRupiah(Number(value)), '']}
                        contentStyle={{ fontSize: '11px', borderRadius: '6px' }}
                      />
                      <Legend wrapperStyle={{ fontSize: '10px', paddingTop: '8px' }} />
                      <Bar
                        dataKey="Bangli (Rp)"
                        fill="#0284c7"
                        stackId="a"
                        isAnimationActive={false}
                      />
                      <Bar
                        dataKey="Luar Bangli (Rp)"
                        fill="#f59e0b"
                        stackId="a"
                        isAnimationActive={false}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Pie Chart: Proporsi Unit Bangli vs Luar */}
              <div className="border border-slate-300 rounded-lg p-3.5 bg-white flex flex-col justify-between print-avoid-break">
                <div>
                  <h4 className="text-xs font-bold text-slate-900 mb-1">
                    Proporsi Unit Kendaraan
                  </h4>
                  <p className="text-[10px] text-slate-500">
                    Nopol Bangli vs Luar Bangli ({getMonthName(activeMonth)})
                  </p>
                </div>

                <div className="h-44 w-full relative">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={pieChartData}
                        cx="50%"
                        cy="50%"
                        innerRadius={42}
                        outerRadius={66}
                        paddingAngle={3}
                        dataKey="value"
                        isAnimationActive={false}
                      >
                        {pieChartData.map((item, idx) => (
                          <Cell key={idx} fill={item.color} />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(value: any) => [`${formatNumber(Number(value))} Unit`, 'Jumlah']}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                    <span className="text-lg font-black text-slate-900 tabular-nums">
                      {formatNumber(monthTotals.totalUnit)}
                    </span>
                    <span className="text-[9px] text-slate-500 font-semibold">Total Unit</span>
                  </div>
                </div>

                <div className="space-y-1.5 pt-2 border-t border-slate-200 text-[11px]">
                  {pieChartData.map((item) => {
                    const pct =
                      monthTotals.totalUnit > 0
                        ? ((item.value / monthTotals.totalUnit) * 100).toFixed(1)
                        : '0';
                    return (
                      <div key={item.name} className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: item.color }}
                          />
                          <span className="text-slate-700">{item.name}</span>
                        </div>
                        <span className="font-bold text-slate-900 tabular-nums">
                          {formatNumber(item.value)} ({pct}%)
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Chart 3: Tren Realisasi Bulanan Tahun Berjalan */}
            <div className="border border-slate-300 rounded-lg p-3.5 bg-white print-avoid-break">
              <h4 className="text-xs font-bold text-slate-900 mb-1">
                Grafik Perbandingan Realisasi Bulanan (Tren Antar Bulan)
              </h4>
              <p className="text-[10px] text-slate-500 mb-3">
                Perbandingan total realisasi setiap bulan terhadap target bulanan ({formatRupiah(currentReport.targetBulananRp)})
              </p>
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={monthlyTrendList}
                    margin={{ top: 10, right: 16, left: 8, bottom: 8 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="shortMonth" tick={{ fontSize: 10, fill: '#334155' }} />
                    <YAxis
                      tick={{ fontSize: 10, fill: '#334155' }}
                      tickFormatter={(val) => `Rp ${(val / 1000000).toFixed(0)}Jt`}
                    />
                    <Tooltip
                      formatter={(value: any) => [formatRupiah(Number(value)), '']}
                      contentStyle={{ fontSize: '11px', borderRadius: '6px' }}
                    />
                    <Legend wrapperStyle={{ fontSize: '10px' }} />
                    <ReferenceLine
                      y={currentReport.targetBulananRp}
                      stroke="#dc2626"
                      strokeDasharray="4 4"
                      label={{
                        value: 'Target',
                        position: 'insideTopRight',
                        fill: '#dc2626',
                        fontSize: 10,
                      }}
                    />
                    <Bar
                      dataKey="bangliRp"
                      name="Nopol Bangli (Rp)"
                      fill="#0284c7"
                      stackId="m"
                      isAnimationActive={false}
                    />
                    <Bar
                      dataKey="luarRp"
                      name="Nopol Luar Bangli (Rp)"
                      fill="#f59e0b"
                      stackId="m"
                      isAnimationActive={false}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </section>

          {/* SECTION IV: PERMASALAHAN DAN RENCANA STRATEGI */}
          <section className="space-y-5">
            <div className="border-b-2 border-slate-900 pb-1.5">
              <h3 className="text-sm sm:text-base font-extrabold uppercase tracking-wide text-slate-900 flex items-center gap-2">
                <Target className="w-4 h-4 text-amber-600 no-print" />
                <span>IV. Permasalahan dan Rencana Strategi Tindak Lanjut</span>
              </h3>
            </div>

            {/* A. Permasalahan */}
            <div className="space-y-2.5 print-avoid-break">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-600 no-print" />
                  <span>A. Identifikasi Permasalahan / Kendala di Lapangan</span>
                </h4>
                {isEditMode && (
                  <button
                    type="button"
                    onClick={handleAddProblem}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold bg-slate-900 text-white rounded-md hover:bg-slate-800 cursor-pointer no-print"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Tambah Permasalahan</span>
                  </button>
                )}
              </div>

              <div className="overflow-x-auto print:overflow-visible">
                <table className="w-full text-xs border-collapse border border-slate-900 text-slate-900">
                  <thead>
                    <tr className="bg-slate-200 font-bold text-center uppercase text-[11px]">
                      <th className="border border-slate-900 p-2 w-10">NO</th>
                      <th className="border border-slate-900 p-2 text-left w-1/2">
                        POKOK PERMASALAHAN / KENDALA
                      </th>
                      <th className="border border-slate-900 p-2 text-left">
                        DAMPAK / KETERANGAN
                      </th>
                      {isEditMode && (
                        <th className="border border-slate-900 p-2 w-14 no-print">HAPUS</th>
                      )}
                    </tr>
                  </thead>
                  <tbody>
                    {currentReport.problems.length === 0 ? (
                      <tr>
                        <td
                          colSpan={isEditMode ? 4 : 3}
                          className="border border-slate-900 p-3 text-center text-slate-500"
                        >
                          Belum ada catatan permasalahan.
                        </td>
                      </tr>
                    ) : (
                      currentReport.problems.map((item, idx) => (
                        <tr key={item.id}>
                          <td className="border border-slate-900 p-2 text-center font-bold align-top tabular-nums">
                            {idx + 1}
                          </td>
                          <td className="border border-slate-900 p-2 align-top">
                            {isEditMode ? (
                              <textarea
                                rows={2}
                                value={item.permasalahan}
                                onChange={(e) =>
                                  handleUpdateProblem(item.id, 'permasalahan', e.target.value)
                                }
                                placeholder="Tuliskan pokok permasalahan..."
                                className="w-full p-1.5 text-xs border border-slate-300 rounded"
                              />
                            ) : (
                              <span>{item.permasalahan || '-'}</span>
                            )}
                          </td>
                          <td className="border border-slate-900 p-2 align-top">
                            {isEditMode ? (
                              <textarea
                                rows={2}
                                value={item.dampak}
                                onChange={(e) =>
                                  handleUpdateProblem(item.id, 'dampak', e.target.value)
                                }
                                placeholder="Dampak terhadap layanan/realisasi..."
                                className="w-full p-1.5 text-xs border border-slate-300 rounded"
                              />
                            ) : (
                              <span>{item.dampak || '-'}</span>
                            )}
                          </td>
                          {isEditMode && (
                            <td className="border border-slate-900 p-2 text-center align-top no-print">
                              <button
                                type="button"
                                onClick={() => handleRemoveProblem(item.id)}
                                className="p-1 text-rose-600 hover:bg-rose-50 rounded cursor-pointer"
                                title="Hapus Baris"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </td>
                          )}
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* B. Rencana Strategi */}
            <div className="space-y-2.5 print-avoid-break">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                  <Target className="w-3.5 h-3.5 text-emerald-600 no-print" />
                  <span>B. Rencana Strategi &amp; Langkah Tindak Lanjut</span>
                </h4>
                {isEditMode && (
                  <button
                    type="button"
                    onClick={handleAddStrategy}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold bg-emerald-700 text-white rounded-md hover:bg-emerald-600 cursor-pointer no-print"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Tambah Strategi</span>
                  </button>
                )}
              </div>

              <div className="overflow-x-auto print:overflow-visible">
                <table className="w-full text-xs border-collapse border border-slate-900 text-slate-900">
                  <thead>
                    <tr className="bg-slate-200 font-bold text-center uppercase text-[11px]">
                      <th className="border border-slate-900 p-2 w-10">NO</th>
                      <th className="border border-slate-900 p-2 text-left w-[38%]">
                        RENCANA STRATEGI / LANGKAH AKSI
                      </th>
                      <th className="border border-slate-900 p-2 text-left">
                        TARGET / OUTPUT YANG DIHARAPKAN
                      </th>
                      <th className="border border-slate-900 p-2 text-left w-36">
                        PENANGGUNG JAWAB
                      </th>
                      <th className="border border-slate-900 p-2 text-left w-32">
                        WAKTU PELAKSANAAN
                      </th>
                      {isEditMode && (
                        <th className="border border-slate-900 p-2 w-14 no-print">HAPUS</th>
                      )}
                    </tr>
                  </thead>
                  <tbody>
                    {currentReport.strategies.length === 0 ? (
                      <tr>
                        <td
                          colSpan={isEditMode ? 6 : 5}
                          className="border border-slate-900 p-3 text-center text-slate-500"
                        >
                          Belum ada rencana strategi.
                        </td>
                      </tr>
                    ) : (
                      currentReport.strategies.map((item, idx) => (
                        <tr key={item.id}>
                          <td className="border border-slate-900 p-2 text-center font-bold align-top tabular-nums">
                            {idx + 1}
                          </td>
                          <td className="border border-slate-900 p-2 align-top">
                            {isEditMode ? (
                              <textarea
                                rows={2}
                                value={item.strategi}
                                onChange={(e) =>
                                  handleUpdateStrategy(item.id, 'strategi', e.target.value)
                                }
                                placeholder="Langkah strategi..."
                                className="w-full p-1.5 text-xs border border-slate-300 rounded"
                              />
                            ) : (
                              <span>{item.strategi || '-'}</span>
                            )}
                          </td>
                          <td className="border border-slate-900 p-2 align-top">
                            {isEditMode ? (
                              <textarea
                                rows={2}
                                value={item.targetOutput}
                                onChange={(e) =>
                                  handleUpdateStrategy(item.id, 'targetOutput', e.target.value)
                                }
                                placeholder="Target/Output..."
                                className="w-full p-1.5 text-xs border border-slate-300 rounded"
                              />
                            ) : (
                              <span>{item.targetOutput || '-'}</span>
                            )}
                          </td>
                          <td className="border border-slate-900 p-2 align-top">
                            {isEditMode ? (
                              <input
                                type="text"
                                value={item.pic}
                                onChange={(e) =>
                                  handleUpdateStrategy(item.id, 'pic', e.target.value)
                                }
                                placeholder="Penanggung jawab..."
                                className="w-full p-1.5 text-xs border border-slate-300 rounded"
                              />
                            ) : (
                              <span>{item.pic || '-'}</span>
                            )}
                          </td>
                          <td className="border border-slate-900 p-2 align-top">
                            {isEditMode ? (
                              <input
                                type="text"
                                value={item.jadwal}
                                onChange={(e) =>
                                  handleUpdateStrategy(item.id, 'jadwal', e.target.value)
                                }
                                placeholder="Waktu..."
                                className="w-full p-1.5 text-xs border border-slate-300 rounded"
                              />
                            ) : (
                              <span>{item.jadwal || '-'}</span>
                            )}
                          </td>
                          {isEditMode && (
                            <td className="border border-slate-900 p-2 text-center align-top no-print">
                              <button
                                type="button"
                                onClick={() => handleRemoveStrategy(item.id)}
                                className="p-1 text-rose-600 hover:bg-rose-50 rounded cursor-pointer"
                                title="Hapus Baris"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </td>
                          )}
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </section>

          {/* SECTION V: LAMPIRAN FOTO KEGIATAN (OPTIONAL IF ANY PHOTOS EXIST) */}
          {includePhotos && entriesWithPhotos.length > 0 && (
            <section className="space-y-4">
              <div className="border-b-2 border-slate-900 pb-1.5">
                <h3 className="text-sm sm:text-base font-extrabold uppercase tracking-wide text-slate-900">
                  V. Lampiran Dokumentasi Foto Kegiatan ({getMonthName(activeMonth)})
                </h3>
              </div>

              <div className="space-y-3">
                {entriesWithPhotos.map((entry, idx) => (
                  <div
                    key={entry.id}
                    className="print-avoid-break border border-slate-300 rounded-lg p-3 bg-white space-y-2.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs border-b border-slate-200 pb-1.5">
                      <span className="font-bold text-slate-900">
                        {idx + 1}. {entry.kantorDesa} &mdash; {formatDateIndonesian(entry.tanggal)}
                      </span>
                      <span className="text-[11px] text-slate-600 tabular-nums">
                        {formatNumber(entry.realisasiBangliNopol + entry.realisasiLuarNopol)} Unit (
                        {formatRupiah(entry.realisasiBangliRp + entry.realisasiLuarRp)})
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      {(entry.fotoKegiatan || []).map((photoUrl, pIdx) => (
                        <div
                          key={pIdx}
                          className="print-avoid-break border border-slate-300 rounded overflow-hidden bg-slate-50"
                        >
                          <img
                            src={photoUrl}
                            alt={`Dokumentasi ${entry.kantorDesa} ${pIdx + 1}`}
                            referrerPolicy="no-referrer"
                            className="w-full h-44 object-cover block"
                          />
                          <div className="px-2 py-1 text-[10px] font-semibold text-slate-700 bg-white border-t border-slate-200">
                            Foto {pIdx + 1} &middot; {entry.kantorDesa}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* BLOK PENGESAHAN / TANDA TANGAN */}
          <section className="pt-6 print-avoid-break">
            <div className="grid grid-cols-2 gap-8 text-xs text-center text-slate-900">
              <div className="space-y-16">
                <div>
                  <p>Mengetahui,</p>
                  <p className="font-bold">Kepala UPTD Pelayanan Pajak Daerah</p>
                  <p className="font-bold">Kabupaten Bangli</p>
                </div>
                <div>
                  {isEditMode ? (
                    <div className="space-y-1 max-w-xs mx-auto">
                      <input
                        type="text"
                        value={currentReport.kepalaUptd}
                        onChange={(e) =>
                          updateCurrentReport((prev) => ({ ...prev, kepalaUptd: e.target.value }))
                        }
                        className="w-full px-2 py-1 text-center text-xs font-bold border border-slate-300 rounded"
                      />
                      <input
                        type="text"
                        value={currentReport.nipKepala}
                        onChange={(e) =>
                          updateCurrentReport((prev) => ({ ...prev, nipKepala: e.target.value }))
                        }
                        className="w-full px-2 py-1 text-center text-[11px] border border-slate-300 rounded"
                      />
                    </div>
                  ) : (
                    <>
                      <p className="font-bold underline">{currentReport.kepalaUptd}</p>
                      <p className="text-[11px] text-slate-600">{currentReport.nipKepala}</p>
                    </>
                  )}
                </div>
              </div>

              <div className="space-y-16">
                <div>
                  <p>Bangli, {formatDateIndonesian(currentReport.tanggalLaporan)}</p>
                  <p className="font-bold">Pelaksana / Koordinator</p>
                  <p className="font-bold">Samsat Metulung Desa Kabupaten Bangli</p>
                </div>
                <div>
                  {isEditMode ? (
                    <div className="space-y-1 max-w-xs mx-auto">
                      <input
                        type="text"
                        value={currentReport.koordinator}
                        onChange={(e) =>
                          updateCurrentReport((prev) => ({ ...prev, koordinator: e.target.value }))
                        }
                        className="w-full px-2 py-1 text-center text-xs font-bold border border-slate-300 rounded"
                      />
                      <input
                        type="text"
                        value={currentReport.nipKoordinator}
                        onChange={(e) =>
                          updateCurrentReport((prev) => ({
                            ...prev,
                            nipKoordinator: e.target.value,
                          }))
                        }
                        className="w-full px-2 py-1 text-center text-[11px] border border-slate-300 rounded"
                      />
                    </div>
                  ) : (
                    <>
                      <p className="font-bold underline">{currentReport.koordinator}</p>
                      <p className="text-[11px] text-slate-600">{currentReport.nipKoordinator}</p>
                    </>
                  )}
                </div>
              </div>
            </div>
          </section>

        </div>
      </div>
    </div>
  );
};
