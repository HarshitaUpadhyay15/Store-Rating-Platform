import { ArrowDown, ArrowUp, ArrowUpDown, Check, Eye, EyeOff, Star, X } from 'lucide-react';
import { useState } from 'react';
import {
  ADDRESS_MAX_LENGTH,
  NAME_MAX_LENGTH,
  NAME_MIN_LENGTH,
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
  getPasswordChecks,
} from '../../shared/validation';

export function NameInput({
  id,
  label = 'Full Name',
  value,
  onChange,
  error,
  placeholder = 'Minimum 20 characters (e.g., Jonathan Alexander Mercer)',
}: {
  id: string;
  label?: string;
  value: string;
  onChange: (value: string) => void;
  error?: string | null;
  placeholder?: string;
}) {
  const len = value.trim().length;
  const meetsMin = len >= NAME_MIN_LENGTH && len <= NAME_MAX_LENGTH;

  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between gap-2">
        <label htmlFor={id} className="text-sm font-medium text-slate-800">
          {label}
        </label>
        <span
          className={`font-mono text-xs tabular-nums ${
            len === 0 ? 'text-slate-400' : meetsMin ? 'text-emerald-700' : 'text-amber-700'
          }`}
        >
          {len}/{NAME_MAX_LENGTH} chars (min {NAME_MIN_LENGTH})
        </span>
      </div>
      <input
        id={id}
        type="text"
        value={value}
        maxLength={NAME_MAX_LENGTH}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={`w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
          error
            ? 'border-red-300 focus:border-red-500 focus:ring-red-100'
            : 'border-slate-200 focus:border-indigo-600 focus:ring-indigo-100'
        }`}
      />
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  );
}

export function EmailInput({
  id,
  label = 'Email Address',
  value,
  onChange,
  error,
  placeholder = 'name@example.com',
}: {
  id: string;
  label?: string;
  value: string;
  onChange: (value: string) => void;
  error?: string | null;
  placeholder?: string;
}) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-slate-800">
        {label}
      </label>
      <input
        id={id}
        type="email"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={`w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
          error
            ? 'border-red-300 focus:border-red-500 focus:ring-red-100'
            : 'border-slate-200 focus:border-indigo-600 focus:ring-indigo-100'
        }`}
      />
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  );
}

export function AddressInput({
  id,
  label = 'Address',
  value,
  onChange,
  error,
  placeholder = 'Street, City, State, Postal Code',
}: {
  id: string;
  label?: string;
  value: string;
  onChange: (value: string) => void;
  error?: string | null;
  placeholder?: string;
}) {
  const len = value.trim().length;
  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between gap-2">
        <label htmlFor={id} className="text-sm font-medium text-slate-800">
          {label}
        </label>
        <span
          className={`font-mono text-xs tabular-nums ${
            len > ADDRESS_MAX_LENGTH ? 'text-red-600' : 'text-slate-400'
          }`}
        >
          {len}/{ADDRESS_MAX_LENGTH}
        </span>
      </div>
      <textarea
        id={id}
        rows={2}
        value={value}
        maxLength={ADDRESS_MAX_LENGTH}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={`w-full rounded-lg border bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
          error
            ? 'border-red-300 focus:border-red-500 focus:ring-red-100'
            : 'border-slate-200 focus:border-indigo-600 focus:ring-indigo-100'
        }`}
      />
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  );
}

export function PasswordInput({
  id,
  label = 'Password',
  value,
  onChange,
  error,
  showRules = false,
  placeholder = '8–16 characters',
}: {
  id: string;
  label?: string;
  value: string;
  onChange: (value: string) => void;
  error?: string | null;
  showRules?: boolean;
  placeholder?: string;
}) {
  const [visible, setVisible] = useState(false);
  const checks = getPasswordChecks(value);

  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-slate-800">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type={visible ? 'text' : 'password'}
          value={value}
          maxLength={showRules ? PASSWORD_MAX_LENGTH : undefined}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className={`w-full rounded-lg border bg-white py-2.5 pl-3.5 pr-10 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
            error
              ? 'border-red-300 focus:border-red-500 focus:ring-red-100'
              : 'border-slate-200 focus:border-indigo-600 focus:ring-indigo-100'
          }`}
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? 'Hide password' : 'Show password'}
          className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
        >
          {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </div>
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
      {showRules && (
        <ul className="mt-2 space-y-1 text-xs">
          <li className={`flex items-center gap-1.5 ${checks.lengthValid ? 'text-emerald-700' : 'text-slate-500'}`}>
            {checks.lengthValid ? <Check className="h-3.5 w-3.5" /> : <X className="h-3.5 w-3.5 text-slate-400" />}
            <span>
              {PASSWORD_MIN_LENGTH}–{PASSWORD_MAX_LENGTH} characters
            </span>
          </li>
          <li className={`flex items-center gap-1.5 ${checks.hasUppercase ? 'text-emerald-700' : 'text-slate-500'}`}>
            {checks.hasUppercase ? <Check className="h-3.5 w-3.5" /> : <X className="h-3.5 w-3.5 text-slate-400" />}
            <span>At least one uppercase letter (A–Z)</span>
          </li>
          <li className={`flex items-center gap-1.5 ${checks.hasSpecialChar ? 'text-emerald-700' : 'text-slate-500'}`}>
            {checks.hasSpecialChar ? <Check className="h-3.5 w-3.5" /> : <X className="h-3.5 w-3.5 text-slate-400" />}
            <span>At least one special character (!@#$%^&*...)</span>
          </li>
        </ul>
      )}
    </div>
  );
}

export function SortHeaderButton({
  label,
  field,
  activeField,
  direction,
  onSort,
  align = 'left',
}: {
  label: string;
  field: string;
  activeField: string;
  direction: 'asc' | 'desc';
  onSort: (field: string) => void;
  align?: 'left' | 'right';
}) {
  const isActive = activeField === field;
  return (
    <button
      type="button"
      onClick={() => onSort(field)}
      className={`inline-flex items-center gap-1.5 whitespace-nowrap text-xs font-semibold tracking-wide text-slate-600 transition-colors hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 rounded ${
        align === 'right' ? 'ml-auto flex-row-reverse' : ''
      }`}
    >
      <span>{label}</span>
      {isActive ? (
        direction === 'asc' ? (
          <ArrowUp className="h-3.5 w-3.5 text-indigo-700" />
        ) : (
          <ArrowDown className="h-3.5 w-3.5 text-indigo-700" />
        )
      ) : (
        <ArrowUpDown className="h-3.5 w-3.5 text-slate-400" />
      )}
    </button>
  );
}

export function RatingStarsDisplay({
  rating,
  count,
}: {
  rating: number | null;
  count?: number;
}) {
  if (rating === null) {
    return <span className="text-xs text-slate-400">No ratings yet</span>;
  }
  return (
    <div className="inline-flex items-center gap-1.5 whitespace-nowrap">
      <Star className="h-3.5 w-3.5 fill-amber-500 text-amber-500" aria-hidden="true" />
      <span className="font-mono text-sm font-medium text-slate-900 tabular-nums">
        {rating.toFixed(1)}
      </span>
      <span className="text-xs text-slate-400 tabular-nums">/ 5</span>
      {typeof count === 'number' && (
        <>
          <span className="text-slate-300" aria-hidden="true">
            ·
          </span>
          <span className="text-xs text-slate-500 tabular-nums">
            {count} {count === 1 ? 'rating' : 'ratings'}
          </span>
        </>
      )}
    </div>
  );
}
