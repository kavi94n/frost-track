// L'escalade automatique : si le chef d'équipe n'a pas résolu à temps, le responsable est
// alerté ; si le responsable n'a pas résolu non plus, la directrice est alertée.
// Tout se calcule à partir de la date du signalement : aucun serveur payant n'est nécessaire,
// chaque tableau de bord recalcule les alertes toutes les 30 secondes.
import type { Gravite, Statut } from './anomalies'

const MINUTE = 60_000

export interface Delais {
  /** Temps laissé au chef d'équipe, en minutes. */
  chef: number
  /** Temps supplémentaire laissé au responsable, en minutes. */
  responsable: number
}

/** Une anomalie critique doit être traitée beaucoup plus vite. */
export const DELAIS: Record<Gravite, Delais> = {
  critique: { chef: 60, responsable: 60 },
  normale: { chef: 240, responsable: 240 },
}

export type Niveau = 'chef' | 'responsable' | 'directrice'

export interface Escalade {
  /** Qui doit s'en occuper maintenant. */
  niveau: Niveau
  /** Prochaine échéance, ou null si la directrice est déjà alertée. */
  echeance: Date | null
  /** Minutes de retard sur le délai total, 0 si pas encore en retard. */
  retard: number
}

interface AEscalader {
  gravite: Gravite
  statut: Statut
  cree_le: string
}

/** null : anomalie résolue, plus rien à surveiller. */
export function escalade({ gravite, statut, cree_le }: AEscalader, maintenant: Date): Escalade | null {
  if (statut === 'resolu') return null
  const debut = new Date(cree_le).getTime()
  const { chef, responsable } = DELAIS[gravite]
  const finChef = debut + chef * MINUTE
  const finResponsable = finChef + responsable * MINUTE
  const t = maintenant.getTime()

  if (t < finChef) return { niveau: 'chef', echeance: new Date(finChef), retard: 0 }
  if (t < finResponsable) {
    return { niveau: 'responsable', echeance: new Date(finResponsable), retard: Math.floor((t - finChef) / MINUTE) }
  }
  return { niveau: 'directrice', echeance: null, retard: Math.floor((t - finChef) / MINUTE) }
}

/** Les alertes que voit chaque personne : le responsable voit celles qui lui sont remontées,
    la directrice celles qui lui sont remontées. Le chef voit tout ce qui est en retard. */
export function estAlertePour(role: Niveau, e: Escalade | null): boolean {
  if (!e || e.niveau === 'chef') return false
  return role === 'chef' || role === 'responsable' || e.niveau === 'directrice'
}

/** 45 → "45 min", 60 → "1 h", 135 → "2 h 15" */
export function formaterDuree(minutes: number): string {
  if (minutes < 60) return `${minutes} min`
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  return m ? `${h} h ${String(m).padStart(2, '0')}` : `${h} h`
}
