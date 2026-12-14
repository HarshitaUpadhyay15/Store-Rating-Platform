import { useCallback, useEffect, useState } from 'react';
import { KeyRound, LogOut, Search, Star, Store, X } from 'lucide-react';
import { ROLE_LABELS, type PublicUser, type StoreListing } from '../../shared/validation';
import { ApiError, apiFetch } from '../lib/api';
import { RatingStarsDisplay, SortHeaderButton } from './FormFields';
import { PasswordModal } from './PasswordModal';

export function UserDashboard({
  currentUser,
  onLogout,
}: {
  currentUser: PublicUser;
  onLogout: () => void;
}) {
  const [stores, setStores] = useState<StoreListing[]>([]);
  const [loading, setLoading] = useState(true);
  const [nameFilter, setNameFilter] = useState('');
  const [addressFilter, setAddressFilter] = useState('');
  const [sortBy, setSortBy] = useState('name');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [showPasswordModal, setShowPasswordModal] = useState(false);

  // Active rating modal state
  const [ratingTarget, setRatingTarget] = useState<StoreListing | null>(null);
  const [selectedStars, setSelectedStars] = useState<number>(5);
  const [hoverStars, setHoverStars] = useState<number | null>(null);
  const [submittingRating, setSubmittingRating] = useState(false);

  const loadStores = useCallback(async () => {
    try {
      const params = new URLSearchParams({
        name: nameFilter,
        address: addressFilter,
        sortBy,
        sortDir,
      });
      const res = await apiFetch<{ stores: StoreListing[] }>(`/api/stores?${params.toString()}`);
      setStores(res.stores);
    } catch (err) {
      setBanner({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'Unable to load registered stores.',
      });
    } finally {
      setLoading(false);
    }
  }, [nameFilter, addressFilter, sortBy, sortDir]);

  useEffect(() => {
    loadStores();
  }, [loadStores]);

  function handleSort(field: string) {
    if (sortBy === field) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(field);
      setSortDir('asc');
    }
  }

  function openRatingDialog(store: StoreListing) {
    setRatingTarget(store);
    setSelectedStars(store.userRating ?? 5);
    setHoverStars(null);
  }

  async function submitRating() {
    if (!ratingTarget) return;
    setSubmittingRating(true);
    try {
      const res = await apiFetch<{ store: StoreListing | null }>(
        `/api/stores/${ratingTarget.id}/rating`,
        {
          method: 'POST',
          body: JSON.stringify({ rating: selectedStars }),
        },
      );
      setBanner({
        type: 'success',
        text: `${ratingTarget.userRating ? 'Updated' : 'Submitted'} ${selectedStars}/5 rating for ${ratingTarget.name}.`,
      });
      setRatingTarget(null);
      if (res.store) {
        setStores((prev) => prev.map((s) => (s.id === res.store!.id ? res.store! : s)));
      } else {
        await loadStores();
      }
    } catch (err) {
      setBanner({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'Failed to save rating.',
      });
    } finally {
      setSubmittingRating(false);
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
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
              Registered Stores
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Search stores by name or address and submit or update your rating from 1 to 5.
            </p>
          </div>
          <p className="font-mono text-xs text-slate-500 tabular-nums">
            {stores.length} {stores.length === 1 ? 'store' : 'stores'} listed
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

        <section className="rounded-xl border border-slate-200 bg-white">
          <div className="grid grid-cols-1 gap-3 border-b border-slate-200 bg-slate-50/70 p-4 sm:grid-cols-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={nameFilter}
                onChange={(e) => setNameFilter(e.target.value)}
                placeholder="Search by Store Name..."
                className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none"
              />
            </div>

            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={addressFilter}
                onChange={(e) => setAddressFilter(e.target.value)}
                placeholder="Search by Address..."
                className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none"
              />
            </div>

            <button
              type="button"
              onClick={() => {
                setNameFilter('');
                setAddressFilter('');
              }}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Reset Search
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/50">
                  <th className="px-6 py-3.5">
                    <SortHeaderButton
                      label="Store Name"
                      field="name"
                      activeField={sortBy}
                      direction={sortDir}
                      onSort={handleSort}
                    />
                  </th>
                  <th className="px-6 py-3.5">
                    <SortHeaderButton
                      label="Address"
                      field="address"
                      activeField={sortBy}
                      direction={sortDir}
                      onSort={handleSort}
                    />
                  </th>
                  <th className="px-6 py-3.5">
                    <SortHeaderButton
                      label="Overall Rating"
                      field="overallRating"
                      activeField={sortBy}
                      direction={sortDir}
                      onSort={handleSort}
                    />
                  </th>
                  <th className="px-6 py-3.5">
                    <SortHeaderButton
                      label="Your Rating"
                      field="userRating"
                      activeField={sortBy}
                      direction={sortDir}
                      onSort={handleSort}
                    />
                  </th>
                  <th className="px-6 py-3.5 text-right text-xs font-semibold tracking-wide text-slate-600">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {loading ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-10 text-center text-slate-400">
                      Loading registered stores...
                    </td>
                  </tr>
                ) : stores.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-12 text-center">
                      <Store className="mx-auto h-7 w-7 text-slate-300" />
                      <p className="mt-2 text-sm font-medium text-slate-700">
                        No registered stores available
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        {nameFilter || addressFilter
                          ? 'Try clearing your search filters to see all stores.'
                          : 'A System Administrator has not added stores yet.'}
                      </p>
                    </td>
                  </tr>
                ) : (
                  stores.map((store) => (
                    <tr key={store.id} className="hover:bg-slate-50/70">
                      <td className="px-6 py-4 font-medium text-slate-900">{store.name}</td>
                      <td className="max-w-xs px-6 py-4 text-slate-600">{store.address}</td>
                      <td className="px-6 py-4">
                        <RatingStarsDisplay rating={store.overallRating} count={store.totalRatings} />
                      </td>
                      <td className="px-6 py-4">
                        {store.userRating !== null ? (
                          <div className="inline-flex items-center gap-1.5">
                            <Star className="h-3.5 w-3.5 fill-indigo-600 text-indigo-600" />
                            <span className="font-mono text-sm font-semibold text-indigo-800 tabular-nums">
                              {store.userRating}
                            </span>
                            <span className="text-xs text-slate-400">/ 5</span>
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400">Not submitted</span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <button
                          type="button"
                          onClick={() => openRatingDialog(store)}
                          className={`whitespace-nowrap rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors ${
                            store.userRating !== null
                              ? 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                              : 'bg-indigo-700 text-white hover:bg-indigo-800'
                          }`}
                        >
                          {store.userRating !== null ? 'Modify Rating' : 'Submit Rating'}
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </main>

      {/* Rating Dialog */}
      {ratingTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-lg">
            <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">
                  {ratingTarget.userRating !== null ? 'Modify Rating' : 'Submit Store Rating'}
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">{ratingTarget.name}</p>
              </div>
              <button
                type="button"
                onClick={() => setRatingTarget(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="py-4 text-center">
              <p className="mb-3 text-sm text-slate-600">Select a rating from 1 to 5 stars</p>
              <div className="flex items-center justify-center gap-2">
                {[1, 2, 3, 4, 5].map((value) => {
                  const active = (hoverStars ?? selectedStars) >= value;
                  return (
                    <button
                      key={value}
                      type="button"
                      onMouseEnter={() => setHoverStars(value)}
                      onMouseLeave={() => setHoverStars(null)}
                      onClick={() => setSelectedStars(value)}
                      aria-label={`Rate ${value} out of 5`}
                      className="rounded-lg p-2 transition-transform hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
                    >
                      <Star
                        className={`h-8 w-8 ${
                          active ? 'fill-amber-500 text-amber-500' : 'text-slate-300'
                        }`}
                      />
                    </button>
                  );
                })}
              </div>
              <p className="mt-3 font-mono text-sm font-medium text-slate-900 tabular-nums">
                Selected: {selectedStars} / 5
              </p>
            </div>

            <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={() => setRatingTarget(null)}
                className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={submitRating}
                disabled={submittingRating}
                className="rounded-lg bg-indigo-700 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-800 disabled:opacity-60"
              >
                {submittingRating ? 'Saving...' : 'Save Rating'}
              </button>
            </div>
          </div>
        </div>
      )}

      <PasswordModal
        open={showPasswordModal}
        onClose={() => setShowPasswordModal(false)}
        onSuccess={(msg) => setBanner({ type: 'success', text: msg })}
      />
    </div>
  );
}
