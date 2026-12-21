import React from 'react';
import { 
  ChevronRight, 
  ChevronLeft, 
  Search, 
  Trash2, 
  FileQuestion 
} from 'lucide-react';
import { format } from 'date-fns';
import { id } from 'date-fns/locale';
import { clsx } from 'clsx';
import { HasilUjian, JenisUjian, PesertaMaster } from '../../types';

const PAGE_SIZE_OPTIONS = [10, 25, 50, 100];
const MONTH_NAMES = ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];

interface PaginationProps {
  page: number;
  pageSize: number;
  total: number;
  onPageChange: (p: number) => void;
  onPageSizeChange: (n: number) => void;
}

const Pagination: React.FC<PaginationProps> = ({ page, pageSize, total, onPageChange, onPageSizeChange }) => {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const start = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const end = Math.min(page * pageSize, total);

  // Nomor halaman yang ditampilkan: maksimal 5 di sekitar halaman aktif
  const first = Math.max(1, Math.min(page - 2, totalPages - 4));
  const last = Math.min(totalPages, first + 4);
  const pages: number[] = [];
  for (let i = first; i <= last; i++) pages.push(i);

  const btn = 'min-w-[32px] h-8 px-2 rounded-lg text-xs font-bold transition-all';

  return (
    <div className="px-4 md:px-6 py-4 border-t border-[#E6E1E5] bg-[#FDFCFB] flex flex-col md:flex-row md:items-center md:justify-between gap-3">
      <div className="flex items-center gap-3 text-xs text-[#49454F]">
        <span>Menampilkan <b>{start}–{end}</b> dari <b>{total}</b></span>
        <label className="flex items-center gap-1.5">
          <span>Baris:</span>
          <select
            value={pageSize}
            onChange={e => onPageSizeChange(Number(e.target.value))}
            className="px-2 py-1 bg-white border border-[#E6E1E5] rounded-lg text-xs focus:ring-2 focus:ring-[#6750A4]"
          >
            {PAGE_SIZE_OPTIONS.map(n => <option key={n} value={n}>{n}</option>)}
          </select>
        </label>
      </div>
      <div className="flex items-center gap-1">
        <button
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
          className={clsx(btn, 'text-[#49454F] hover:bg-[#F3F0F5] disabled:opacity-30 disabled:hover:bg-transparent')}
          title="Sebelumnya"
        >
          <ChevronLeft size={16} className="inline" />
        </button>
        {first > 1 && (
          <>
            <button onClick={() => onPageChange(1)} className={clsx(btn, 'text-[#49454F] hover:bg-[#F3F0F5]')}>1</button>
            {first > 2 && <span className="px-1 text-[#9CA3AF] text-xs">…</span>}
          </>
        )}
        {pages.map(n => (
          <button
            key={n}
            onClick={() => onPageChange(n)}
            className={clsx(btn, n === page ? 'bg-[#6750A4] text-white' : 'text-[#49454F] hover:bg-[#F3F0F5]')}
          >
            {n}
          </button>
        ))}
        {last < totalPages && (
          <>
            {last < totalPages - 1 && <span className="px-1 text-[#9CA3AF] text-xs">…</span>}
            <button onClick={() => onPageChange(totalPages)} className={clsx(btn, 'text-[#49454F] hover:bg-[#F3F0F5]')}>{totalPages}</button>
          </>
        )}
        <button
          onClick={() => onPageChange(page + 1)}
          disabled={page >= totalPages}
          className={clsx(btn, 'text-[#49454F] hover:bg-[#F3F0F5] disabled:opacity-30 disabled:hover:bg-transparent')}
          title="Berikutnya"
        >
          <ChevronRight size={16} className="inline" />
        </button>
      </div>
    </div>
  );
};

interface HasilManagementProps {
  results: HasilUjian[];
  jenisUjian: JenisUjian[];
  peserta: PesertaMaster[];
  showHasilDetail: boolean;
  setShowHasilDetail: (val: boolean) => void;
  selectedHasilJenis: string | null;
  setSelectedHasilJenis: (val: string | null) => void;
  selectedHasilDate: string | null;
  setSelectedHasilDate: (val: string | null) => void;
  searchTerm: string;
  setSearchTerm: (val: string) => void;
  deleteHasil: (id: string) => void;
  setSelectedResultForCheating: (r: HasilUjian) => void;
  setShowCheatingModal: (val: boolean) => void;
}

export const HasilManagement: React.FC<HasilManagementProps> = ({
  results,
  jenisUjian,
  peserta,
  showHasilDetail,
  setShowHasilDetail,
  selectedHasilJenis,
  setSelectedHasilJenis,
  selectedHasilDate,
  setSelectedHasilDate,
  searchTerm,
  setSearchTerm,
  deleteHasil,
  setSelectedResultForCheating,
  setShowCheatingModal,
}) => {

  // --- Filter ringkasan: tahun (default tahun berjalan), bulan, jenis ujian ---
  const currentYear = new Date().getFullYear();
  const [yearSel, setYearSel] = React.useState<string>(''); // '' = ikuti tahun berjalan, 'all' = semua tahun
  const [monthSel, setMonthSel] = React.useState<string>('all');
  const [jenisSel, setJenisSel] = React.useState<string>('all');
  const selectedYear = yearSel || String(currentYear);

  // --- Pagination ---
  const [summaryPage, setSummaryPage] = React.useState(1);
  const [summaryPageSize, setSummaryPageSize] = React.useState(10);
  const [detailPage, setDetailPage] = React.useState(1);
  const [detailPageSize, setDetailPageSize] = React.useState(10);

  const availableYears = React.useMemo(() => {
    const ys = new Set<number>([currentYear]);
    results.forEach(r => {
      const y = new Date(r.waktu_selesai).getFullYear();
      if (!isNaN(y)) ys.add(y);
    });
    return Array.from(ys).sort((a, b) => b - a);
  }, [results, currentYear]);

  const filteredResults = React.useMemo(() => {
    return results.filter(r => {
      const d = new Date(r.waktu_selesai);
      if (selectedYear !== 'all' && d.getFullYear() !== Number(selectedYear)) return false;
      if (monthSel !== 'all' && d.getMonth() !== Number(monthSel)) return false;
      if (jenisSel !== 'all' && r.jenis_ujian_id !== jenisSel) return false;
      return true;
    });
  }, [results, selectedYear, monthSel, jenisSel]);

  const groupedSummary = React.useMemo(() => {
    const grouped = filteredResults.reduce((acc, curr) => {
      try {
        const date = format(new Date(curr.waktu_selesai), 'yyyy-MM-dd');
        const key = `${date}_${curr.jenis_ujian_id}`;
        if (!acc[key]) {
          acc[key] = {
            date,
            jenis_id: curr.jenis_ujian_id,
            total: 0,
            lulus: 0,
            tidakLulus: 0
          };
        }
        acc[key].total++;
        if (curr.status_lulus) acc[key].lulus++;
        else acc[key].tidakLulus++;
      } catch (e) {
        console.error('Invalid date in results:', curr.waktu_selesai);
      }
      return acc;
    }, {} as Record<string, any>);

    return Object.values(grouped).sort((a: any, b: any) => b.date.localeCompare(a.date));
  }, [filteredResults]);

  const summaryTotalPages = Math.max(1, Math.ceil(groupedSummary.length / summaryPageSize));
  const safeSummaryPage = Math.min(summaryPage, summaryTotalPages);
  const pagedSummary = React.useMemo(
    () => groupedSummary.slice((safeSummaryPage - 1) * summaryPageSize, safeSummaryPage * summaryPageSize),
    [groupedSummary, safeSummaryPage, summaryPageSize]
  );

  const detailedResults = React.useMemo(() => {
    if (!selectedHasilJenis || !selectedHasilDate) return [];
    return results
      .filter(r => r.jenis_ujian_id === selectedHasilJenis && format(new Date(r.waktu_selesai), 'yyyy-MM-dd') === selectedHasilDate)
      .filter(r => r.nama.toLowerCase().includes(searchTerm.toLowerCase()) || (r.nik && r.nik.includes(searchTerm)));
  }, [results, selectedHasilJenis, selectedHasilDate, searchTerm]);

  // Kembali ke halaman 1 saat pencarian / ujian / tanggal detail berubah
  React.useEffect(() => { setDetailPage(1); }, [searchTerm, selectedHasilJenis, selectedHasilDate]);

  const detailTotalPages = Math.max(1, Math.ceil(detailedResults.length / detailPageSize));
  const safeDetailPage = Math.min(detailPage, detailTotalPages);
  const pagedDetail = React.useMemo(
    () => detailedResults.slice((safeDetailPage - 1) * detailPageSize, safeDetailPage * detailPageSize),
    [detailedResults, safeDetailPage, detailPageSize]
  );

  return (
    <div className="space-y-6">
      {!showHasilDetail ? (
        <div className="bg-white rounded-[32px] border border-[#E6E1E5] shadow-sm overflow-hidden">
          {/* Filter */}
          <div className="p-4 md:p-6 border-b border-[#E6E1E5] bg-[#FDFCFB] flex flex-col md:flex-row md:items-end gap-3">
            <div className="flex-1 grid grid-cols-1 sm:grid-cols-3 gap-3">
              <label className="block">
                <span className="block text-[10px] font-bold uppercase tracking-wider text-[#49454F] mb-1">Tahun</span>
                <select
                  value={selectedYear}
                  onChange={e => { setYearSel(e.target.value === String(currentYear) ? '' : e.target.value); setSummaryPage(1); }}
                  className="w-full px-3 py-2 bg-white border border-[#E6E1E5] rounded-xl text-sm focus:ring-2 focus:ring-[#6750A4]"
                >
                  <option value="all">Semua Tahun</option>
                  {availableYears.map(y => (
                    <option key={y} value={y}>{y === currentYear ? `${y} (Tahun ini)` : y}</option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="block text-[10px] font-bold uppercase tracking-wider text-[#49454F] mb-1">Bulan</span>
                <select
                  value={monthSel}
                  onChange={e => { setMonthSel(e.target.value); setSummaryPage(1); }}
                  className="w-full px-3 py-2 bg-white border border-[#E6E1E5] rounded-xl text-sm focus:ring-2 focus:ring-[#6750A4]"
                >
                  <option value="all">Semua Bulan</option>
                  {MONTH_NAMES.map((m, i) => <option key={m} value={i}>{m}</option>)}
                </select>
              </label>
              <label className="block">
                <span className="block text-[10px] font-bold uppercase tracking-wider text-[#49454F] mb-1">Jenis Ujian</span>
                <select
                  value={jenisSel}
                  onChange={e => { setJenisSel(e.target.value); setSummaryPage(1); }}
                  className="w-full px-3 py-2 bg-white border border-[#E6E1E5] rounded-xl text-sm focus:ring-2 focus:ring-[#6750A4]"
                >
                  <option value="all">Semua Jenis Ujian</option>
                  {jenisUjian.map(j => <option key={j.id} value={j.id}>{j.nama}</option>)}
                </select>
              </label>
            </div>
            <p className="text-xs text-[#49454F] md:text-right md:whitespace-nowrap">
              <b>{filteredResults.length}</b> hasil ujian
            </p>
          </div>
          <div className="overflow-x-auto scrollbar-hide">
            <table className="w-full text-left border-collapse min-w-[600px]">
              <thead className="bg-[#F3F0F5] text-[#49454F] text-[10px] md:text-xs uppercase tracking-wider">
                <tr>
                  <th className="px-4 md:px-6 py-4 font-bold">Tanggal</th>
                  <th className="px-4 md:px-6 py-4 font-bold">Nama Ujian</th>
                  <th className="px-4 md:px-6 py-4 font-bold text-center">Total</th>
                  <th className="px-4 md:px-6 py-4 font-bold text-center hidden sm:table-cell">Lulus</th>
                  <th className="px-4 md:px-6 py-4 font-bold text-center hidden sm:table-cell">Gagal</th>
                  <th className="px-4 md:px-6 py-4 font-bold"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6E1E5]">
                {pagedSummary.map((summary: any) => (
                  <tr 
                    key={`${summary.date}_${summary.jenis_id}`}
                    className="hover:bg-[#FDFCFB] transition-colors cursor-pointer group"
                    onClick={() => {
                      setSelectedHasilJenis(summary.jenis_id);
                      setSelectedHasilDate(summary.date);
                      setShowHasilDetail(true);
                      setSearchTerm(''); // Reset search when entering detail
                    }}
                  >
                    <td className="px-4 md:px-6 py-4 text-xs md:text-sm font-medium">
                      {format(new Date(summary.date), 'dd MMM yyyy', { locale: id })}
                    </td>
                    <td className="px-4 md:px-6 py-4 text-xs md:text-sm font-bold text-[#6750A4]">
                      {jenisUjian.find(j => j.id === summary.jenis_id)?.nama || 'Ujian Tidak Diketahui'}
                    </td>
                    <td className="px-4 md:px-6 py-4 text-center font-bold text-xs md:text-sm">{summary.total}</td>
                    <td className="px-4 md:px-6 py-4 text-center hidden sm:table-cell">
                      <span className="px-2 py-0.5 rounded-full bg-[#E8F5E9] text-[#2E7D32] text-[10px] font-bold">
                        {summary.lulus}
                      </span>
                    </td>
                    <td className="px-4 md:px-6 py-4 text-center hidden sm:table-cell">
                      <span className="px-2 py-0.5 rounded-full bg-[#F9DEDC] text-[#B3261E] text-[10px] font-bold">
                        {summary.tidakLulus}
                      </span>
                    </td>
                    <td className="px-4 md:px-6 py-4 text-right">
                      <ChevronRight size={18} className="text-[#49454F] group-hover:translate-x-1 transition-transform inline" />
                    </td>
                  </tr>
                ))}
                {groupedSummary.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-6 py-12 text-center text-[#49454F]">
                      Tidak ada data hasil ujian untuk filter ini.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <Pagination
            page={safeSummaryPage}
            pageSize={summaryPageSize}
            total={groupedSummary.length}
            onPageChange={setSummaryPage}
            onPageSizeChange={n => { setSummaryPageSize(n); setSummaryPage(1); }}
          />
        </div>
      ) : (
        <div className="bg-white rounded-[32px] border border-[#E6E1E5] shadow-sm overflow-hidden">
          <div className="p-4 md:p-6 border-b border-[#E6E1E5] flex flex-col md:flex-row justify-between items-start md:items-center bg-[#FDFCFB] gap-4">
            <div className="flex items-center gap-3">
              <button 
                onClick={() => {
                  setShowHasilDetail(false);
                  setSelectedHasilJenis(null);
                  setSelectedHasilDate(null);
                }}
                className="p-2 hover:bg-[#F3F0F5] rounded-full transition-all"
              >
                <ChevronLeft size={20} />
              </button>
              <div>
                <h3 className="text-lg font-bold leading-tight">
                  {jenisUjian.find(j => j.id === selectedHasilJenis)?.nama || 'Ujian Tidak Diketahui'}
                </h3>
                <p className="text-[10px] md:text-xs text-[#49454F]">
                  {selectedHasilDate ? format(new Date(selectedHasilDate), 'dd MMMM yyyy', { locale: id }) : '-'}
                </p>
              </div>
            </div>
            <div className="relative w-full md:w-64">
              <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-[#49454F]">
                <Search size={16} />
              </div>
              <input 
                type="text" 
                placeholder="Cari Nama..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-white border border-[#E6E1E5] rounded-xl text-sm focus:ring-2 focus:ring-[#6750A4]"
              />
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-[#F3F0F5] text-[#49454F] text-[10px] md:text-xs uppercase tracking-wider">
                <tr>
                  <th className="px-4 md:px-6 py-4 font-bold">Nama</th>
                  <th className="px-4 md:px-6 py-4 font-bold">NIK / No.ID</th>
                  <th className="px-4 md:px-6 py-4 font-bold text-center">Nilai</th>
                  <th className="px-4 md:px-6 py-4 font-bold">Perusahaan</th>
                  <th className="px-4 md:px-6 py-4 font-bold text-center">Status</th>
                  <th className="px-4 md:px-6 py-4 font-bold text-center">Info</th>
                  <th className="px-4 md:px-6 py-4 font-bold text-center">Hapus</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6E1E5]">
                {pagedDetail.map((r) => (
                  <tr key={r.id} className="hover:bg-[#FDFCFB] transition-colors">
                    <td className="px-4 md:px-6 py-4">
                      <p className="font-bold text-[#1C1B1F] text-xs md:text-sm">{r.nama}</p>
                    </td>
                    <td className="px-4 md:px-6 py-4">
                      <p className="text-[10px] text-[#49454F] font-mono">{r.nik || '-'}</p>
                    </td>
                    <td className="px-4 md:px-6 py-4 text-center">
                      <span className={clsx(
                        "text-sm md:text-base font-black",
                        r.nilai >= 70 ? 'text-[#2E7D32]' : 'text-[#B3261E]'
                      )}>
                        {r.nilai}
                      </span>
                    </td>
                    <td className="px-4 md:px-6 py-4">
                      <p className="text-xs text-[#49454F]">{r.perusahaan || peserta.find(p => p.nik === r.nik)?.perusahaan || '-'}</p>
                    </td>
                    <td className="px-4 md:px-6 py-4 text-center">
                      <span className={clsx(
                        "px-2 py-0.5 rounded-full text-[9px] font-bold uppercase",
                        r.status_lulus ? 'bg-[#E8F5E9] text-[#2E7D32]' : 'bg-[#F9DEDC] text-[#B3261E]'
                      )}>
                        {r.status_lulus 
                          ? (r.profil_data?.is_remedial ? 'Lulus Remedial' : 'Lulus') 
                          : (r.profil_data?.is_remedial ? 'Tidak Lulus Remedial' : 'Tidak Lulus')
                        }
                      </span>
                    </td>
                    <td className="px-4 md:px-6 py-4 text-center">
                      <button 
                        onClick={() => {
                          setSelectedResultForCheating(r);
                          setShowCheatingModal(true);
                        }}
                        className="p-1.5 text-[#49454F] hover:text-[#6750A4] hover:bg-[#EADDFF] rounded-lg transition-all"
                        title="Lihat Upaya Kecurangan"
                      >
                        <FileQuestion size={16} />
                      </button>
                    </td>
                    <td className="px-4 md:px-6 py-4 text-center">
                      <button
                        onClick={() => deleteHasil(r.id)}
                        className="p-1.5 text-[#B3261E] hover:bg-[#F9DEDC] rounded-lg transition-all"
                        title="Hapus Hasil Ujian"
                      >
                        <Trash2 size={16} />
                      </button>
                    </td>
                  </tr>
                ))}
                {detailedResults.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-6 py-12 text-center text-[#49454F]">
                      Tidak ada data yang cocok.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <Pagination
            page={safeDetailPage}
            pageSize={detailPageSize}
            total={detailedResults.length}
            onPageChange={setDetailPage}
            onPageSizeChange={n => { setDetailPageSize(n); setDetailPage(1); }}
          />
        </div>
      )}
    </div>
  );
};
