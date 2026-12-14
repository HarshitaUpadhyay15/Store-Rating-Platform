import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  Building2,
  Eye,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Plus,
  Search,
  Star,
  Store,
  Users,
  X,
} from 'lucide-react';
import {
  ROLE_LABELS,
  ROLES,
  validateAddress,
  validateEmail,
  validateName,
  validatePassword,
  type AdminStats,
  type PublicUser,
  type StoreListing,
  type UserDetail,
  type UserRole,
} from '../../shared/validation';
import { ApiError, apiFetch } from '../lib/api';
import {
  AddressInput,
  EmailInput,
  NameInput,
  PasswordInput,
  RatingStarsDisplay,
  SortHeaderButton,
} from './FormFields';
import { PasswordModal } from './PasswordModal';

type AdminTab = 'overview' | 'stores' | 'users';

export function AdminDashboard({
  currentUser,
  onLogout,
}: {
  currentUser: PublicUser;
  onLogout: () => void;
}) {
  const [tab, setTab] = useState<AdminTab>('overview');
  const [stats, setStats] = useState<AdminStats>({ totalUsers: 0, totalStores: 0, totalRatings: 0 });
  const [stores, setStores] = useState<StoreListing[]>([]);
  const [users, setUsers] = useState<PublicUser[]>([]);
  const [storeOwners, setStoreOwners] = useState<PublicUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Store filters & sorting
  const [storeFilterName, setStoreFilterName] = useState('');
  const [storeFilterEmail, setStoreFilterEmail] = useState('');
  const [storeFilterAddress, setStoreFilterAddress] = useState('');
  const [storeSortBy, setStoreSortBy] = useState('name');
  const [storeSortDir, setStoreSortDir] = useState<'asc' | 'desc'>('asc');

  // User filters & sorting
  const [userFilterName, setUserFilterName] = useState('');
  const [userFilterEmail, setUserFilterEmail] = useState('');
  const [userFilterAddress, setUserFilterAddress] = useState('');
  const [userFilterRole, setUserFilterRole] = useState('ALL');
  const [userSortBy, setUserSortBy] = useState('name');
  const [userSortDir, setUserSortDir] = useState<'asc' | 'desc'>('asc');

  // Modals
  const [showAddUser, setShowAddUser] = useState(false);
  const [showAddStore, setShowAddStore] = useState(false);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [selectedUserDetail, setSelectedUserDetail] = useState<UserDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const loadStatsAndOwners = useCallback(async () => {
    try {
      const [statsRes, ownersRes] = await Promise.all([
        apiFetch<{ stats: AdminStats }>('/api/admin/dashboard'),
        apiFetch<{ users: PublicUser[] }>('/api/admin/users?role=STORE_OWNER'),
      ]);
      setStats(statsRes.stats);
      setStoreOwners(ownersRes.users);
    } catch (err) {
      setBanner({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'Unable to load dashboard stats.',
      });
    }
  }, []);

  const loadStores = useCallback(async () => {
    try {
      const params = new URLSearchParams({
        name: storeFilterName,
        email: storeFilterEmail,
        address: storeFilterAddress,
        sortBy: storeSortBy,
        sortDir: storeSortDir,
      });
      const res = await apiFetch<{ stores: StoreListing[] }>(`/api/admin/stores?${params.toString()}`);
      setStores(res.stores);
    } catch (err) {
      setBanner({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'Unable to load stores.',
      });
    }
  }, [storeFilterName, storeFilterEmail, storeFilterAddress, storeSortBy, storeSortDir]);

  const loadUsers = useCallback(async () => {
    try {
      const params = new URLSearchParams({
        name: userFilterName,
        email: userFilterEmail,
        address: userFilterAddress,
        role: userFilterRole,
        sortBy: userSortBy,
        sortDir: userSortDir,
      });
      const res = await apiFetch<{ users: PublicUser[] }>(`/api/admin/users?${params.toString()}`);
      setUsers(res.users);
    } catch (err) {
      setBanner({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'Unable to load users.',
      });
    }
  }, [userFilterName, userFilterEmail, userFilterAddress, userFilterRole, userSortBy, userSortDir]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([loadStatsAndOwners(), loadStores(), loadUsers()]).finally(() => {
      if (active) setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [loadStatsAndOwners, loadStores, loadUsers]);

  function handleStoreSort(field: string) {
    if (storeSortBy === field) {
      setStoreSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setStoreSortBy(field);
      setStoreSortDir('asc');
    }
  }

  function handleUserSort(field: string) {
    if (userSortBy === field) {
      setUserSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setUserSortBy(field);
      setUserSortDir('asc');
    }
  }

  async function openUserDetail(userId: number) {
    setDetailLoading(true);
    try {
      const res = await apiFetch<{ user: UserDetail }>(`/api/admin/users/${userId}`);
      setSelectedUserDetail(res.user);
    } catch (err) {
      setBanner({
        type: 'error',
        text: err instanceof ApiError ? err.message : 'Unable to fetch user details.',
      });
    } finally {
      setDetailLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen bg-slate-50">
      {/* Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-slate-200 bg-white lg:flex">
        <div className="border-b border-slate-200 px-6 py-5">
          <span className="font-display text-lg font-bold tracking-tight text-slate-900">
            StorePulse
          </span>
        </div>

        <nav className="flex-1 space-y-1 p-4">
          <button
            type="button"
            onClick={() => setTab('overview')}
            className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
              tab === 'overview'
                ? 'bg-indigo-50 text-indigo-800'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <LayoutDashboard className="h-4 w-4" />
            <span>Overview</span>
          </button>

          <button
            type="button"
            onClick={() => setTab('stores')}
            className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
              tab === 'stores'
                ? 'bg-indigo-50 text-indigo-800'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <Store className="h-4 w-4" />
            <span>Stores Directory</span>
          </button>

          <button
            type="button"
            onClick={() => setTab('users')}
            className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
              tab === 'users'
                ? 'bg-indigo-50 text-indigo-800'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <Users className="h-4 w-4" />
            <span>Users Directory</span>
          </button>
        </nav>

        <div className="border-t border-slate-200 p-4 space-y-2">
          <div className="px-2 py-1">
            <p className="truncate text-sm font-medium text-slate-900">{currentUser.name}</p>
            <p className="truncate text-xs text-slate-500">
              {ROLE_LABELS[currentUser.role]} · {currentUser.email}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowPasswordModal(true)}
            className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-slate-600 hover:bg-slate-100 hover:text-slate-900"
          >
            <KeyRound className="h-4 w-4" />
            <span>Update Password</span>
          </button>
          <button
            type="button"
            onClick={onLogout}
            className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-red-700 hover:bg-red-50"
          >
            <LogOut className="h-4 w-4" />
            <span>Log Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="border-b border-slate-200 bg-white px-6 py-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2 text-sm">
              <span className="font-semibold text-slate-900 lg:hidden">StorePulse</span>
              <span className="text-slate-300 lg:hidden">/</span>
              <span className="text-slate-500">System Administrator</span>
              <span className="text-slate-300">/</span>
              <span className="font-medium text-slate-900">
                {tab === 'overview' ? 'Overview' : tab === 'stores' ? 'Stores' : 'Users'}
              </span>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setShowAddStore(true)}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add Store</span>
              </button>
              <button
                type="button"
                onClick={() => setShowAddUser(true)}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-indigo-700 px-3.5 py-2 text-xs font-medium text-white hover:bg-indigo-800"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add User</span>
              </button>
              <button
                type="button"
                onClick={onLogout}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50 lg:hidden"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Log Out</span>
              </button>
            </div>
          </div>

          {/* Mobile Tabs */}
          <div className="mt-3 flex gap-1 border-t border-slate-100 pt-3 lg:hidden">
            {(['overview', 'stores', 'users'] as AdminTab[]).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTab(t)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium capitalize ${
                  tab === t ? 'bg-indigo-50 text-indigo-800' : 'text-slate-600'
                }`}
              >
                {t}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setShowPasswordModal(true)}
              className="ml-auto rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-600"
            >
              Password
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 space-y-6 p-6">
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

          {/* KPI Strip */}
          <section className="grid grid-cols-1 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white sm:grid-cols-3 sm:divide-x sm:divide-y-0">
            <div className="p-6">
              <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                <span>Total Registered Users</span>
                <Users className="h-4 w-4 text-slate-400" />
              </div>
              <p className="mt-2 font-mono text-3xl font-semibold text-slate-900 tabular-nums">
                {stats.totalUsers}
              </p>
            </div>
            <div className="p-6">
              <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                <span>Total Registered Stores</span>
                <Building2 className="h-4 w-4 text-slate-400" />
              </div>
              <p className="mt-2 font-mono text-3xl font-semibold text-slate-900 tabular-nums">
                {stats.totalStores}
              </p>
            </div>
            <div className="p-6">
              <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                <span>Total Submitted Ratings</span>
                <Star className="h-4 w-4 text-amber-500" />
              </div>
              <p className="mt-2 font-mono text-3xl font-semibold text-slate-900 tabular-nums">
                {stats.totalRatings}
              </p>
            </div>
          </section>

          {/* Stores Section */}
          {(tab === 'overview' || tab === 'stores') && (
            <section className="rounded-xl border border-slate-200 bg-white">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 px-6 py-4">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">Stores Directory</h2>
                  <p className="text-xs text-slate-500">
                    Filter by name, email, or address and sort any column.
                  </p>
                </div>
                {tab === 'overview' && (
                  <button
                    type="button"
                    onClick={() => setTab('stores')}
                    className="text-xs font-medium text-indigo-700 hover:text-indigo-800"
                  >
                    Manage Stores
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 gap-3 border-b border-slate-100 bg-slate-50/70 px-6 py-3 sm:grid-cols-4">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={storeFilterName}
                    onChange={(e) => setStoreFilterName(e.target.value)}
                    placeholder="Filter by store name"
                    className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-8 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none"
                  />
                </div>
                <input
                  type="text"
                  value={storeFilterEmail}
                  onChange={(e) => setStoreFilterEmail(e.target.value)}
                  placeholder="Filter by store email"
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none"
                />
                <input
                  type="text"
                  value={storeFilterAddress}
                  onChange={(e) => setStoreFilterAddress(e.target.value)}
                  placeholder="Filter by store address"
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => {
                    setStoreFilterName('');
                    setStoreFilterEmail('');
                    setStoreFilterAddress('');
                  }}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50"
                >
                  Clear Filters
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/50">
                      <th className="px-6 py-3">
                        <SortHeaderButton
                          label="Store Name"
                          field="name"
                          activeField={storeSortBy}
                          direction={storeSortDir}
                          onSort={handleStoreSort}
                        />
                      </th>
                      <th className="px-6 py-3">
                        <SortHeaderButton
                          label="Email"
                          field="email"
                          activeField={storeSortBy}
                          direction={storeSortDir}
                          onSort={handleStoreSort}
                        />
                      </th>
                      <th className="px-6 py-3">
                        <SortHeaderButton
                          label="Address"
                          field="address"
                          activeField={storeSortBy}
                          direction={storeSortDir}
                          onSort={handleStoreSort}
                        />
                      </th>
                      <th className="px-6 py-3 text-right">
                        <SortHeaderButton
                          label="Rating"
                          field="overallRating"
                          activeField={storeSortBy}
                          direction={storeSortDir}
                          onSort={handleStoreSort}
                          align="right"
                        />
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {loading ? (
                      <tr>
                        <td colSpan={4} className="px-6 py-8 text-center text-slate-400">
                          Loading stores...
                        </td>
                      </tr>
                    ) : stores.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="px-6 py-10 text-center">
                          <p className="text-sm font-medium text-slate-700">No stores found</p>
                          <p className="mt-1 text-xs text-slate-500">
                            Add a store or adjust your search filters to view results.
                          </p>
                          <button
                            type="button"
                            onClick={() => setShowAddStore(true)}
                            className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-indigo-700 px-3.5 py-2 text-xs font-medium text-white hover:bg-indigo-800"
                          >
                            <Plus className="h-3.5 w-3.5" />
                            <span>Add First Store</span>
                          </button>
                        </td>
                      </tr>
                    ) : (
                      stores.map((store) => (
                        <tr key={store.id} className="hover:bg-slate-50/70">
                          <td className="px-6 py-3.5 font-medium text-slate-900">
                            <div>{store.name}</div>
                            {store.ownerName && (
                              <div className="text-xs font-normal text-slate-500">
                                Owner: {store.ownerName}
                              </div>
                            )}
                          </td>
                          <td className="px-6 py-3.5 font-mono text-xs text-slate-600">
                            {store.email}
                          </td>
                          <td className="max-w-xs px-6 py-3.5 text-slate-600">{store.address}</td>
                          <td className="px-6 py-3.5 text-right">
                            <RatingStarsDisplay
                              rating={store.overallRating}
                              count={store.totalRatings}
                            />
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* Users Section */}
          {(tab === 'overview' || tab === 'users') && (
            <section className="rounded-xl border border-slate-200 bg-white">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 px-6 py-4">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">Users Directory</h2>
                  <p className="text-xs text-slate-500">
                    Click any user row to inspect full profile details and Store Owner ratings.
                  </p>
                </div>
                {tab === 'overview' && (
                  <button
                    type="button"
                    onClick={() => setTab('users')}
                    className="text-xs font-medium text-indigo-700 hover:text-indigo-800"
                  >
                    Manage Users
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 gap-3 border-b border-slate-100 bg-slate-50/70 px-6 py-3 sm:grid-cols-5">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={userFilterName}
                    onChange={(e) => setUserFilterName(e.target.value)}
                    placeholder="Filter by name"
                    className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-8 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none"
                  />
                </div>
                <input
                  type="text"
                  value={userFilterEmail}
                  onChange={(e) => setUserFilterEmail(e.target.value)}
                  placeholder="Filter by email"
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none"
                />
                <input
                  type="text"
                  value={userFilterAddress}
                  onChange={(e) => setUserFilterAddress(e.target.value)}
                  placeholder="Filter by address"
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none"
                />
                <select
                  aria-label="Filter by role"
                  value={userFilterRole}
                  onChange={(e) => setUserFilterRole(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-indigo-600 focus:outline-none"
                >
                  <option value="ALL">All Roles</option>
                  <option value={ROLES.SYSTEM_ADMIN}>System Administrator</option>
                  <option value={ROLES.NORMAL_USER}>Normal User</option>
                  <option value={ROLES.STORE_OWNER}>Store Owner</option>
                </select>
                <button
                  type="button"
                  onClick={() => {
                    setUserFilterName('');
                    setUserFilterEmail('');
                    setUserFilterAddress('');
                    setUserFilterRole('ALL');
                  }}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50"
                >
                  Clear Filters
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/50">
                      <th className="px-6 py-3">
                        <SortHeaderButton
                          label="Name"
                          field="name"
                          activeField={userSortBy}
                          direction={userSortDir}
                          onSort={handleUserSort}
                        />
                      </th>
                      <th className="px-6 py-3">
                        <SortHeaderButton
                          label="Email"
                          field="email"
                          activeField={userSortBy}
                          direction={userSortDir}
                          onSort={handleUserSort}
                        />
                      </th>
                      <th className="px-6 py-3">
                        <SortHeaderButton
                          label="Address"
                          field="address"
                          activeField={userSortBy}
                          direction={userSortDir}
                          onSort={handleUserSort}
                        />
                      </th>
                      <th className="px-6 py-3">
                        <SortHeaderButton
                          label="Role"
                          field="role"
                          activeField={userSortBy}
                          direction={userSortDir}
                          onSort={handleUserSort}
                        />
                      </th>
                      <th className="px-6 py-3 text-right text-xs font-semibold tracking-wide text-slate-600">
                        Details
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {loading ? (
                      <tr>
                        <td colSpan={5} className="px-6 py-8 text-center text-slate-400">
                          Loading users...
                        </td>
                      </tr>
                    ) : users.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="px-6 py-10 text-center">
                          <p className="text-sm font-medium text-slate-700">No matching users</p>
                          <p className="mt-1 text-xs text-slate-500">
                            Adjust your filters or create a new user account.
                          </p>
                        </td>
                      </tr>
                    ) : (
                      users.map((u) => (
                        <tr
                          key={u.id}
                          onClick={() => openUserDetail(u.id)}
                          className="cursor-pointer hover:bg-slate-50/80"
                        >
                          <td className="px-6 py-3.5 font-medium text-slate-900">{u.name}</td>
                          <td className="px-6 py-3.5 font-mono text-xs text-slate-600">{u.email}</td>
                          <td className="max-w-xs px-6 py-3.5 text-slate-600">{u.address}</td>
                          <td className="px-6 py-3.5 text-xs font-medium text-slate-700">
                            {ROLE_LABELS[u.role]}
                          </td>
                          <td className="px-6 py-3.5 text-right">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                openUserDetail(u.id);
                              }}
                              className="inline-flex items-center gap-1 text-xs font-medium text-indigo-700 hover:text-indigo-800"
                            >
                              <Eye className="h-3.5 w-3.5" />
                              <span>Inspect</span>
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </main>
      </div>

      {/* Add User Modal */}
      {showAddUser && (
        <AddUserModal
          onClose={() => setShowAddUser(false)}
          onCreated={async (created) => {
            setShowAddUser(false);
            setBanner({ type: 'success', text: `Created ${ROLE_LABELS[created.role]} account for ${created.name}.` });
            await Promise.all([loadStatsAndOwners(), loadUsers()]);
          }}
        />
      )}

      {/* Add Store Modal */}
      {showAddStore && (
        <AddStoreModal
          storeOwners={storeOwners}
          onClose={() => setShowAddStore(false)}
          onCreated={async (storeName) => {
            setShowAddStore(false);
            setBanner({ type: 'success', text: `Registered store "${storeName}".` });
            await Promise.all([loadStatsAndOwners(), loadStores(), loadUsers()]);
          }}
        />
      )}

      {/* User Detail Modal */}
      {(selectedUserDetail || detailLoading) && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-6 shadow-lg">
            <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-4">
              <h2 className="text-lg font-semibold text-slate-900">User Account Details</h2>
              <button
                type="button"
                onClick={() => setSelectedUserDetail(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {detailLoading || !selectedUserDetail ? (
              <p className="py-8 text-center text-sm text-slate-500">Loading details...</p>
            ) : (
              <div className="space-y-4">
                <dl className="divide-y divide-slate-100 text-sm">
                  <div className="grid grid-cols-3 gap-2 py-2.5">
                    <dt className="text-slate-500">Name</dt>
                    <dd className="col-span-2 font-medium text-slate-900">{selectedUserDetail.name}</dd>
                  </div>
                  <div className="grid grid-cols-3 gap-2 py-2.5">
                    <dt className="text-slate-500">Email</dt>
                    <dd className="col-span-2 font-mono text-xs text-slate-800">
                      {selectedUserDetail.email}
                    </dd>
                  </div>
                  <div className="grid grid-cols-3 gap-2 py-2.5">
                    <dt className="text-slate-500">Role</dt>
                    <dd className="col-span-2 font-medium text-slate-900">
                      {ROLE_LABELS[selectedUserDetail.role]}
                    </dd>
                  </div>
                  <div className="grid grid-cols-3 gap-2 py-2.5">
                    <dt className="text-slate-500">Address</dt>
                    <dd className="col-span-2 text-slate-700">{selectedUserDetail.address}</dd>
                  </div>
                  {selectedUserDetail.role === ROLES.STORE_OWNER && (
                    <div className="grid grid-cols-3 gap-2 py-2.5">
                      <dt className="text-slate-500">Store Rating</dt>
                      <dd className="col-span-2">
                        <RatingStarsDisplay rating={selectedUserDetail.overallStoreRating ?? null} />
                      </dd>
                    </div>
                  )}
                </dl>

                {selectedUserDetail.role === ROLES.STORE_OWNER && (
                  <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                    <h3 className="text-xs font-semibold text-slate-700">Assigned Stores</h3>
                    {selectedUserDetail.ownedStores && selectedUserDetail.ownedStores.length > 0 ? (
                      <ul className="mt-2 divide-y divide-slate-200">
                        {selectedUserDetail.ownedStores.map((st) => (
                          <li key={st.id} className="flex items-center justify-between gap-4 py-2 text-xs">
                            <div>
                              <p className="font-medium text-slate-900">{st.name}</p>
                              <p className="text-slate-500">{st.address}</p>
                            </div>
                            <RatingStarsDisplay rating={st.averageRating} count={st.totalRatings} />
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="mt-2 text-xs text-slate-500">
                        No stores are currently linked to this Store Owner.
                      </p>
                    )}
                  </div>
                )}

                <div className="flex justify-end pt-2">
                  <button
                    type="button"
                    onClick={() => setSelectedUserDetail(null)}
                    className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                  >
                    Close
                  </button>
                </div>
              </div>
            )}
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

function AddUserModal({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: (user: PublicUser) => void;
}) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>(ROLES.NORMAL_USER);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string | null>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    const errors = {
      name: validateName(name),
      email: validateEmail(email),
      address: validateAddress(address),
      password: validatePassword(password),
    };
    if (errors.name || errors.email || errors.address || errors.password) {
      setFieldErrors(errors);
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiFetch<{ user: PublicUser }>('/api/admin/users', {
        method: 'POST',
        body: JSON.stringify({ name, email, address, password, role }),
      });
      onCreated(res.user);
    } catch (err) {
      if (err instanceof ApiError && err.field) {
        setFieldErrors({ [err.field]: err.message });
      } else {
        setFormError(err instanceof ApiError ? err.message : 'Unable to create user.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl border border-slate-200 bg-white p-6 shadow-lg">
        <div className="mb-5 flex items-center justify-between border-b border-slate-100 pb-4">
          <h2 className="text-lg font-semibold text-slate-900">Add New User</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
              {formError}
            </div>
          )}

          <div>
            <label htmlFor="add-user-role" className="mb-1.5 block text-sm font-medium text-slate-800">
              Account Role
            </label>
            <select
              id="add-user-role"
              value={role}
              onChange={(e) => setRole(e.target.value as UserRole)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none"
            >
              <option value={ROLES.NORMAL_USER}>Normal User</option>
              <option value={ROLES.SYSTEM_ADMIN}>System Administrator</option>
              <option value={ROLES.STORE_OWNER}>Store Owner</option>
            </select>
          </div>

          <NameInput id="add-user-name" value={name} onChange={setName} error={fieldErrors['name']} />
          <EmailInput id="add-user-email" value={email} onChange={setEmail} error={fieldErrors['email']} />
          <AddressInput
            id="add-user-address"
            value={address}
            onChange={setAddress}
            error={fieldErrors['address']}
          />
          <PasswordInput
            id="add-user-password"
            value={password}
            onChange={setPassword}
            error={fieldErrors['password']}
            showRules
          />

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-indigo-700 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-800 disabled:opacity-60"
            >
              {submitting ? 'Creating...' : 'Create User'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function AddStoreModal({
  storeOwners,
  onClose,
  onCreated,
}: {
  storeOwners: PublicUser[];
  onClose: () => void;
  onCreated: (storeName: string) => void;
}) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [ownerId, setOwnerId] = useState<string>('');
  const [createOwnerAccount, setCreateOwnerAccount] = useState(false);
  const [ownerPassword, setOwnerPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string | null>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    const errors: Record<string, string | null> = {
      name: validateName(name),
      email: validateEmail(email),
      address: validateAddress(address),
      ownerPassword: createOwnerAccount ? validatePassword(ownerPassword) : null,
    };

    if (errors.name || errors.email || errors.address || errors.ownerPassword) {
      setFieldErrors(errors);
      return;
    }

    setSubmitting(true);
    try {
      await apiFetch('/api/admin/stores', {
        method: 'POST',
        body: JSON.stringify({
          name,
          email,
          address,
          ownerId: !createOwnerAccount && ownerId ? Number(ownerId) : null,
          createOwnerAccount,
          ownerPassword: createOwnerAccount ? ownerPassword : undefined,
        }),
      });
      onCreated(name.trim());
    } catch (err) {
      if (err instanceof ApiError && err.field) {
        setFieldErrors({ [err.field]: err.message });
      } else {
        setFormError(err instanceof ApiError ? err.message : 'Unable to register store.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl border border-slate-200 bg-white p-6 shadow-lg">
        <div className="mb-5 flex items-center justify-between border-b border-slate-100 pb-4">
          <h2 className="text-lg font-semibold text-slate-900">Register New Store</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
              {formError}
            </div>
          )}

          <NameInput
            id="store-name"
            label="Store Name"
            value={name}
            onChange={setName}
            error={fieldErrors['name']}
            placeholder="Minimum 20 characters (e.g., Horizon Artisan Roasters Flagship)"
          />
          <EmailInput
            id="store-email"
            label="Store Email"
            value={email}
            onChange={setEmail}
            error={fieldErrors['email']}
          />
          <AddressInput
            id="store-address"
            label="Store Address"
            value={address}
            onChange={setAddress}
            error={fieldErrors['address']}
          />

          <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 space-y-3">
            <label className="flex items-center gap-2.5 text-sm font-medium text-slate-800">
              <input
                type="checkbox"
                checked={createOwnerAccount}
                onChange={(e) => setCreateOwnerAccount(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-indigo-700 focus:ring-indigo-600"
              />
              <span>Create a Store Owner login account with this email</span>
            </label>

            {createOwnerAccount ? (
              <PasswordInput
                id="store-owner-password"
                label="Store Owner Password"
                value={ownerPassword}
                onChange={setOwnerPassword}
                error={fieldErrors['ownerPassword']}
                showRules
              />
            ) : (
              <div>
                <label htmlFor="store-owner-select" className="mb-1.5 block text-xs font-medium text-slate-600">
                  Or Assign Existing Store Owner (Optional)
                </label>
                <select
                  id="store-owner-select"
                  value={ownerId}
                  onChange={(e) => setOwnerId(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none"
                >
                  <option value="">Unassigned</option>
                  {storeOwners.map((owner) => (
                    <option key={owner.id} value={owner.id}>
                      {owner.name} ({owner.email})
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-indigo-700 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-800 disabled:opacity-60"
            >
              {submitting ? 'Saving...' : 'Register Store'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
