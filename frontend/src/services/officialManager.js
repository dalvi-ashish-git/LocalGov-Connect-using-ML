import supabase from '../utils/supabaseClient';

// Lightweight official manager service to centralize common gov operations
export async function getOfficialsList() {
  const { data, error } = await supabase.from('gov_officials').select('*').order('full_name', { ascending: true });
  if (error) throw error;
  return data || [];
}

export async function getOfficialById(id) {
  if (!id) return null;
  const { data, error } = await supabase.from('gov_officials').select('*').eq('id', id).single();
  if (error) throw error;
  return data;
}

export async function assignIssueToOfficial(issueId, officialId) {
  const { error } = await supabase.from('civic_issues').update({ gov_official_id: officialId }).eq('id', issueId);
  if (error) throw error;
  return true;
}

export async function fetchIssueCountsByStatus() {
  // Return a small aggregate object; for large datasets consider RPC or server side SQL
  const { data, error } = await supabase.from('civic_issues').select('status', { count: 'exact' });
  if (error) throw error;
  const rows = data || [];
  const agg = { total: rows.length, pending: 0, 'in-progress': 0, resolved: 0 };
  rows.forEach(r => {
    const s = (r.status || '').toLowerCase();
    if (agg[s] !== undefined) agg[s] += 1;
  });
  return agg;
}

export async function fetchIssueCountsByCategory() {
  const { data, error } = await supabase.from('civic_issues').select('category');
  if (error) throw error;
  const rows = data || [];
  const counts = {};
  rows.forEach(r => { const c = r.category || 'Other'; counts[c] = (counts[c] || 0) + 1; });
  return counts;
}

export async function fetchIssuesCountByDay(days = 7) {
  const { data, error } = await supabase.from('civic_issues').select('created_at');
  if (error) throw error;
  const now = new Date();
  const buckets = {};
  for (let i = 0; i < days; i++) {
    const d = new Date(now);
    d.setDate(now.getDate() - (days - 1 - i));
    const key = d.toISOString().slice(0, 10);
    buckets[key] = 0;
  }
  (data || []).forEach(r => {
    const key = (r.created_at || '').slice(0, 10);
    if (buckets[key] !== undefined) buckets[key] += 1;
  });
  return Object.keys(buckets).map(k => ({ date: k, count: buckets[k] }));
}

export default {
  getOfficialsList,
  getOfficialById,
  assignIssueToOfficial,
  fetchIssueCountsByStatus,
  fetchIssueCountsByCategory,
  fetchIssuesCountByDay,
};
