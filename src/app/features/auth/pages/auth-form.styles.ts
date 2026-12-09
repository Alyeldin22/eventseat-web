/** Tailwind class lists shared by the auth forms. Logical (start/end) utilities keep RTL correct. */
export const authFormClasses = {
  card: 'mx-auto w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm',
  label: 'block text-sm font-medium text-slate-700',
  input:
    'mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-start shadow-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 focus:outline-none aria-[invalid=true]:border-rose-500',
  submit:
    'w-full rounded-lg bg-indigo-600 px-4 py-2.5 font-medium text-white hover:bg-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 disabled:cursor-not-allowed disabled:opacity-60',
  alert: 'rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700',
  notice: 'rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800',
} as const;
