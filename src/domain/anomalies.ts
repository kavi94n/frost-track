// Les mots de FROST TRACK. Les clés sont les mêmes que dans la base de données.

export const ZONES = {
  'CH-1': 'Chambre 1',
  'CH-3': 'Chambre 3',
  'CH-4': 'Chambre 4',
} as const
export type Zone = keyof typeof ZONES

export const GRAVITES = { normale: 'Normale', critique: 'Critique' } as const
export type Gravite = keyof typeof GRAVITES

export function estZone(valeur: string | null): valeur is Zone {
  return valeur !== null && Object.hasOwn(ZONES, valeur)
}

export interface Proposition {
  titre: string
  /** Phrases prêtes à toucher, pour éviter le clavier avec des gants. */
  phrases: string[]
  gravite: Gravite
  /** Panne d'équipement : envoyée aussi aux techniciens. */
  technique?: boolean
}

export const PROPOSITIONS: Proposition[] = [
  { titre: 'Palette inconnue', phrases: ['Sans étiquette', 'Étiquette illisible', 'Mauvais emplacement', "Sur l'emplacement VIP"], gravite: 'normale' },
  { titre: 'Palette endommagée', phrases: ['Planche cassée', 'Film déchiré', 'Palette qui penche'], gravite: 'normale' },
  {
    titre: 'Palette couchée / risque de chute',
    phrases: ['Palette couchée en hauteur', 'Palette penchée en hauteur', 'Risque de chute au stockage', 'Risque de chute au déstockage'],
    gravite: 'critique',
  },
  { titre: 'Marchandise inconnue', phrases: ['Carton sans référence', 'Produit au mauvais endroit'], gravite: 'normale' },
  { titre: 'Chariot élévateur', phrases: ['Batterie faible', 'Fourches en panne', 'Bruit anormal', 'Fuite'], gravite: 'normale' },
  {
    titre: 'Palettier / rack',
    phrases: [
      'Palettier bloqué, ne bouge plus',
      'Détecteur en défaut',
      'Bloqué à mi-course',
      'Alarme ou voyant allumé',
      'Lisse déformée',
      'Montant abîmé',
      'Goupille manquante',
    ],
    gravite: 'critique',
    technique: true, // les techniciens du site interviennent sur les palettiers
  },
  { titre: 'Sécurité', phrases: ['Glace au sol', 'Passage bloqué', 'Charge instable', 'Porte bloquée'], gravite: 'critique' },
]

/** Assemble la phrase choisie et le texte libre. Vide = rien n'a été précisé. */
export const STATUTS = { nouveau: 'Nouveau', en_cours: 'En cours', resolu: 'Résolu' } as const
export type Statut = keyof typeof STATUTS

export function assemblerDescription(phrase: string, texte: string): string {
  return [phrase, texte.trim()].filter(Boolean).join('. ')
}
