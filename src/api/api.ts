// Le contrat entre les écrans et la base de données.
import type { Gravite, Statut, Zone } from '../domain/anomalies'

export interface Signalement {
  titre: string
  description: string
  zone: Zone
  gravite: Gravite
  /** Adresse de l'emplacement, facultative (ex. 12-03-B). */
  emplacement?: string | null
  /** Panne d'équipement : visible aussi par les techniciens. */
  technique?: boolean
}

export type RoleAdmin = 'chef' | 'responsable' | 'directrice' | 'technicien'

export interface Session {
  nom: string
  role: RoleAdmin
}

export interface Anomalie extends Signalement {
  id: number
  statut: Statut
  /** Le salarié qui a signalé, ou le chef s'il a signalé avec son compte. */
  declarant: string
  cree_le: string
}

export interface Api {
  /** Renvoie le numéro de l'anomalie, ou null si le matricule secret est faux.
      Lance une erreur si la base ne répond pas. */
  signaler(signalement: Signalement, matricule: string): Promise<number | null>

  /** null : pas connecté, ou compte sans rôle. */
  session(): Promise<Session | null>
  /** null : identifiant ou code refusé. */
  connecter(identifiant: string, code: string): Promise<Session | null>
  deconnecter(): Promise<void>

  anomalies(): Promise<Anomalie[]>
  changerStatut(id: number, statut: Statut): Promise<void>
  /** Appelle auChangement quand une anomalie change. Renvoie la fonction d'arrêt. */
  surveiller(auChangement: () => void): () => void
}
