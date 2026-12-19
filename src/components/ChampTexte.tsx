import type { InputHTMLAttributes } from 'react'

interface Props extends InputHTMLAttributes<HTMLInputElement> {
  libelle: string
}

export function ChampTexte({ libelle, ...champ }: Props) {
  return (
    <label className="block">
      <span className="mb-1 block text-lg text-texte-doux">{libelle}</span>
      <input
        {...champ}
        className="min-h-16 w-full rounded-xl border-2 border-bord bg-white px-4 text-xl"
      />
    </label>
  )
}
