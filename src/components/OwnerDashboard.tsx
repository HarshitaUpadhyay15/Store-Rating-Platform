import { useCallback, useEffect, useState } from 'react';
import { Building2, KeyRound, LogOut, Search, Star, Users, X } from 'lucide-react';
import { ROLE_LABELS, type PublicUser, type StoreRatingEntry } from '../../shared/validation';
import { ApiError, apiFetch } from '../lib/api';
import { RatingStarsDisplay, SortHeaderButton } from './FormFields';
import { PasswordModal } from './PasswordModal';

interface OwnerDashboardResponse {
  stores: Array<{
    id: number;
    name: string;
    email: string;
    address: string;
    averageRating: number | null;
    totalRatings: number;
  }>;
  averageRating: number | null;
  totalRatings: number;
  distribution: Array<{ stars: number; count: number }>;
  raters: StoreRatingEntry[];
}

export function OwnerDashboard({
  currentUser,
  onLogout,
}: {
  currentUser: PublicUser;
  onLogout: () => void;
}) {
  const [data, setData] = useState<OwnerDashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('updatedAt');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [showPasswordModal, setShowPasswordModal] = useState(false);

  const loadDashboard = useCallback(async () => {
    try {
      const params = new URLSearchParams({
        search,
        sortBy,
        sortDir,
      });
      const res = await apiFetch<OwnerDashboardResponse>(`/api/owner/dashboard?${params.toString()}`);
      setData(res);
    } catch (err) {
      setBanner({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'Unable to load store owner dashboard.',
      });
    } finally {
      setLoading(false);
    }
  }, [search, sortBy, sortDir]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  function handleSort(field: string) {
    if (sortBy === field) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(field);
      setSortDir('asc');
    }
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-6 py-4">
          <span className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
            StorePulse
          </span>

          <div className="hidden md:flex items-center gap-2 text-sm text-slate-600">
            <span className="font-medium text-slate-900">{currentUser.name}</span>
            <span aria-hidden="true">·</span>
            <span>{ROLE_LABELS[currentUser.role]}</span>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setShowPasswordModal(true)}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <KeyRound className="h-3.5 w-3.5" />
              <span>Update Password</span>
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-slate-800"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Log Out</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-6 py-8">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
            Store Performance & Customer Ratings
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Monitor the average rating of your store and inspect every user rating submission.
          </p>
        </div>

        {banner && (
          <div
            className={`flex items-center justify-between rounded-lg border px-4 py-3 text-sm ${
              banner.type === 'success'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                : 'border-red-200 bg-red-50 text-red-700'
            }`}
          >
            <span>{banner.text}</span>
            <button type="button" onClick={() => setBanner(null)} aria-label="Dismiss message">
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* KPIs & Distribution */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <section className="grid grid-cols-1 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white sm:grid-cols-3 sm:divide-x sm:divide-y-0 lg:col-span-7">
            <div className="p-6">
              <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                <span>Average Store Rating</span>
                <Star className="h-4 w-4 text-amber-500" />
              </div>
              <p className="mt-2 font-mono text-3xl font-semibold text-slate-900 tabular-nums">
                {data?.averageRating !== null && data?.averageRating !== undefined
                  ? data.averageRating.toFixed(2)
                  : '—'}
              </p>
              <p className="mt-1 text-xs text-slate-500">Out of 5.00</p>
            </div>

            <div className="p-6">
              <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                <span>Total User Ratings</span>
                <Users className="h-4 w-4 text-slate-400" />
              </div>
              <p className="mt-2 font-mono text-3xl font-semibold text-slate-900 tabular-nums">
                {data?.totalRatings ?? 0}
              </p>
              <p className="mt-1 text-xs text-slate-500">Submitted reviews</p>
            </div>

            <div className="p-6">
              <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                <span>Managed Stores</span>
                <Building2 className="h-4 w-4 text-slate-400" />
              </div>
              <p className="mt-2 font-mono text-3xl font-semibold text-slate-900 tabular-nums">
                {data?.stores.length ?? 0}
              </p>
              <p className="mt-1 text-xs text-slate-500">Linked to account</p>
            </div>
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-5">
            <h2 className="text-sm font-semibold text-slate-900">Rating Breakdown</h2>
            <div className="mt-3 space-y-2">
              {(data?.distribution ?? [5, 4, 3, 2, 1].map((s) => ({ stars: s, count: 0 }))).map(
                (bucket) => {
                  const pct =
                    data && data.totalRatings > 0
                      ? Math.round((bucket.count / data.totalRatings) * 100)
                      : 0;
                  return (
                    <div key={bucket.stars} className="flex items-center gap-3 text-xs">
                      <span className="w-10 font-mono text-slate-600 tabular-nums">
                        {bucket.stars} ★
                      </span>
                      <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-amber-500 transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="w-8 text-right font-mono text-slate-600 tabular-nums">
                        {bucket.count}
                      </span>
                    </div>
                  );
                },
              )}
            </div>
          </section>
        </div>

        {/* Store list if multiple or single */}
        {data && data.stores.length > 0 && (
          <section className="rounded-xl border border-slate-200 bg-white px-6 py-4">
            <h2 className="mb-3 text-sm font-semibold text-slate-900">Your Store Details</h2>
            <div className="divide-y divide-slate-100">
              {data.stores.map((store) => (
                <div
                  key={store.id}
                  className="flex flex-wrap items-center justify-between gap-4 py-2.5 text-sm"
                >
                  <div>
                    <p className="font-medium text-slate-900">{store.name}</p>
                    <p className="text-xs text-slate-500">
                      {store.email} · {store.address}
                    </p>
                  </div>
                  <RatingStarsDisplay rating={store.averageRating} count={store.totalRatings} />
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Users who submitted ratings */}
        <section className="rounded-xl border border-slate-200 bg-white">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 px-6 py-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Users Who Rated Your Store
              </h2>
              <p className="text-xs text-slate-500">
                Sort by customer name, email, rating score, or date submitted.
              </p>
            </div>
            <div className="relative w-full sm:w-72">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filter by customer name or email..."
                className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/50">
                  <th className="px-6 py-3.5">
                    <SortHeaderButton
                      label="User Name"
                      field="userName"
                      activeField={sortBy}
                      direction={sortDir}
                      onSort={handleSort}
                    />
                  </th>
                  <th className="px-6 py-3.5">
                    <SortHeaderButton
                      label="Email"
                      field="userEmail"
                      activeField={sortBy}
                      direction={sortDir}
                      onSort={handleSort}
                    />
                  </th>
                  <th className="px-6 py-3.5 text-xs font-semibold tracking-wide text-slate-600">
                    Address
                  </th>
                  <th className="px-6 py-3.5">
                    <SortHeaderButton
                      label="Store"
                      field="storeName"
                      activeField={sortBy}
                      direction={sortDir}
                      onSort={handleSort}
                    />
                  </th>
                  <th className="px-6 py-3.5">
                    <SortHeaderButton
                      label="Rating"
                      field="rating"
                      activeField={sortBy}
                      direction={sortDir}
                      onSort={handleSort}
                    />
                  </th>
                  <th className="px-6 py-3.5 text-right">
                    <SortHeaderButton
                      label="Submitted"
                      field="updatedAt"
                      activeField={sortBy}
                      direction={sortDir}
                      onSort={handleSort}
                      align="right"
                    />
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-10 text-center text-slate-400">
                      Loading ratings...
                    </td>
                  </tr>
                ) : !data || data.raters.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-12 text-center">
                      <p className="text-sm font-medium text-slate-700">No ratings submitted yet</p>
                      <p className="mt-1 text-xs text-slate-500">
                        {data && data.stores.length === 0
                          ? 'Ask a System Administrator to assign your Store Owner account to a registered store.'
                          : 'Customer ratings for your store will appear here once submitted.'}
                      </p>
                    </td>
                  </tr>
                ) : (
                  data.raters.map((entry) => (
                    <tr key={entry.id} className="hover:bg-slate-50/70">
                      <td className="px-6 py-3.5 font-medium text-slate-900">{entry.userName}</td>
                      <td className="px-6 py-3.5 font-mono text-xs text-slate-600">
                        {entry.userEmail}
                      </td>
                      <td className="max-w-xs px-6 py-3.5 text-slate-600">{entry.userAddress}</td>
                      <td className="px-6 py-3.5 text-slate-700">{entry.storeName}</td>
                      <td className="px-6 py-3.5">
                        <div className="inline-flex items-center gap-1.5">
                          <Star className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
                          <span className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
                            {entry.rating}
                          </span>
                          <span className="text-xs text-slate-400">/ 5</span>
                        </div>
                      </td>
                      <td className="px-6 py-3.5 text-right font-mono text-xs text-slate-500 tabular-nums">
                        {new Date(entry.updatedAt).toLocaleDateString()}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </main>

      <PasswordModal
        open={showPasswordModal}
        onClose={() => setShowPasswordModal(false)}
        onSuccess={(msg) => setBanner({ type: 'success', text: msg })}
      />
    </div>
  );
}
