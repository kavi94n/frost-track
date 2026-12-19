import type { ButtonHTMLAttributes } from 'react'

/** Le gros bouton d'action. Un seul par écran. */
export function BoutonPrincipal(props: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      {...props}
      className="flex min-h-18 w-full cursor-pointer items-center justify-center gap-3 rounded-xl bg-action px-5 py-3 text-xl font-semibold text-white hover:bg-nuit-clair active:bg-nuit"
    />
  )
}
