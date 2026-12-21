import { createClient } from '@supabase/supabase-js';

const supabaseUrl = (import.meta as any).env.VITE_SUPABASE_URL;
const supabaseAnonKey = (import.meta as any).env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  console.warn('Supabase credentials missing. Please check your .env file.');
}

export const supabase = createClient(
  supabaseUrl || 'https://placeholder.supabase.co',
  supabaseAnonKey || 'placeholder'
);

const PAGE_SIZE = 1000; // batas maksimum per request Supabase (default PostgREST)

/**
 * Mengambil SEMUA baris dari sebuah tabel dengan pagination otomatis,
 * sehingga tidak terpotong oleh batas 1000 baris per query.
 * `orderBy` wajib unik/stabil agar tidak ada baris yang terlewat atau dobel antar halaman.
 */
export async function fetchAllRows<T = any>(
  table: string,
  options: {
    select?: string;
    orderBy?: { column: string; ascending?: boolean }[];
    filter?: (q: any) => any;
  } = {}
): Promise<{ data: T[]; error: any }> {
  const { select = '*', orderBy = [], filter } = options;
  const all: T[] = [];
  let from = 0;

  while (true) {
    let q: any = supabase.from(table).select(select);
    if (filter) q = filter(q);
    for (const o of orderBy) q = q.order(o.column, { ascending: o.ascending ?? true });
    const { data, error } = await q.range(from, from + PAGE_SIZE - 1);
    if (error) return { data: all, error };
    if (!data || data.length === 0) break;
    all.push(...(data as T[]));
    if (data.length < PAGE_SIZE) break;
    from += PAGE_SIZE;
  }
  return { data: all, error: null };
}

/** Memecah array menjadi potongan kecil (untuk insert/upsert/delete .in() massal). */
export function chunkArray<T>(arr: T[], size = 500): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
}
