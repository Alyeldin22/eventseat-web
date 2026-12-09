/** Tailwind class lists shared by the organizer forms (logical utilities keep RTL correct). */
export const formClasses = {
  card: 'mx-auto w-full max-w-3xl rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8',
  label: 'block text-sm font-medium text-slate-700',
  hint: 'mt-1 text-xs text-slate-500',
  input:
    'mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-start shadow-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 focus:outline-none aria-[invalid=true]:border-rose-500 disabled:bg-slate-100',
  submit:
    'rounded-lg bg-indigo-600 px-5 py-2.5 font-medium text-white hover:bg-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 disabled:cursor-not-allowed disabled:opacity-60',
  secondary: 'rounded-lg border border-slate-300 px-5 py-2.5 font-medium hover:bg-slate-50',
  alert: 'rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700',
  notice: 'rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800',
} as const;
