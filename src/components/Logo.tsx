import { CONFIG } from '../config'

export function Logo() {
  return (
    <div className="flex items-center gap-3">
      {/* Logo original de FROST TRACK : un flocon au-dessus d'une palette. */}
      <img src={`${import.meta.env.BASE_URL}logo.svg`} alt="" className="size-11 shrink-0" />
      <div className="leading-tight">
        <p className="text-xl font-semibold whitespace-nowrap">{CONFIG.nom}</p>
        <p className="hidden text-sm text-glacier-vif sm:block">
          {CONFIG.sousTitre}
        </p>
      </div>
    </div>
  )
}
