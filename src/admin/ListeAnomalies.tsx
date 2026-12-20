import {
  IconTool,
  IconAlertTriangle,
  IconBellRinging,
  IconClock,
} from "@tabler/icons-react";
import { useState } from "react";
import { api } from "../api";
import type { Anomalie } from "../api/api";
import { GRAVITES, STATUTS, ZONES, type Statut } from "../domain/anomalies";
import { escalade, formaterDuree, type Escalade } from "../domain/escalade";

const formatHeure = new Intl.DateTimeFormat("fr-FR", { timeStyle: "short" });

function Delai({ e }: { e: Escalade }) {
  if (e.niveau === "chef") {
    return (
      <p className="mt-2 flex items-center gap-2 text-texte-doux">
        <IconClock size={20} aria-hidden="true" />À résoudre avant{" "}
        {formatHeure.format(e.echeance!)} par le chef d'équipe
      </p>
    );
  }
  return (
    <p
      className={`mt-2 flex items-center gap-2 font-semibold ${e.niveau === "directrice" ? "text-alerte" : "text-retard"}`}
    >
      <IconBellRinging size={20} aria-hidden="true" />
      {e.niveau === "responsable"
        ? `Responsable alerté : en retard de ${formaterDuree(e.retard)}, à résoudre avant ${formatHeure.format(e.echeance!)}`
        : `Directrice alertée : en retard de ${formaterDuree(e.retard)}`}
    </p>
  );
}

const formatDate = new Intl.DateTimeFormat("fr-FR", {
  dateStyle: "short",
  timeStyle: "short",
});
const BADGE =
  "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 font-semibold";
const COULEUR_STATUT: Record<Statut, string> = {
  nouveau: "bg-glacier",
  en_cours: "bg-retard-clair text-retard",
  resolu: "bg-valide-clair text-valide",
};

interface Props {
  anomalies: Anomalie[];
  /** Seul le chef peut changer le statut. */
  modifiable: boolean;
  maintenant: Date;
  onChange: () => void;
}

export function ListeAnomalies({
  anomalies,
  modifiable,
  maintenant,
  onChange,
}: Props) {
  const [erreur, setErreur] = useState<number | null>(null);

  async function changer(id: number, statut: Statut) {
    setErreur(null);
    try {
      await api.changerStatut(id, statut);
      onChange();
    } catch {
      setErreur(id);
    }
  }

  if (anomalies.length === 0) {
    return (
      <p className="rounded-xl border border-bord bg-white p-5 text-lg">
        Aucune anomalie dans cette liste.
      </p>
    );
  }

  return (
    <ul className="space-y-3">
      {anomalies.map((a) => {
        const e = escalade(a, maintenant);
        return (
          <li key={a.id} className="rounded-xl border border-bord bg-white p-4">
            <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
              <div className="min-w-0">
                <p className="text-texte-doux">N° {a.id}</p>
                <p className="text-xl font-semibold break-words">{a.titre}</p>
                <p className="break-words">{a.description}</p>
                {a.emplacement && (
                  <p className="font-semibold break-words">Emplacement : {a.emplacement}</p>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                {a.technique && (
                  <span className={`${BADGE} bg-glacier text-nuit`}>
                    <IconTool size={18} aria-hidden="true" />
                    Technicien
                  </span>
                )}
                {a.gravite === "critique" && (
                  <span className={`${BADGE} bg-alerte-clair text-alerte`}>
                    <IconAlertTriangle size={18} aria-hidden="true" />
                    {GRAVITES.critique}
                  </span>
                )}
                <span className={`${BADGE} ${COULEUR_STATUT[a.statut]}`}>
                  {STATUTS[a.statut]}
                </span>
              </div>
            </div>
            <p className="mt-2 text-texte-doux">
              <strong className="font-semibold text-nuit">{a.declarant}</strong>
              , {ZONES[a.zone]}, {formatDate.format(new Date(a.cree_le))}
            </p>
            {e && <Delai e={e} />}
            {modifiable && (
              <div
                role="group"
                aria-label={`Statut de l'anomalie ${a.id}`}
                className="mt-3 grid grid-cols-3 gap-2"
              >
                {(Object.keys(STATUTS) as Statut[]).map((s) => (
                  <button
                    key={s}
                    type="button"
                    aria-pressed={a.statut === s}
                    onClick={() => a.statut !== s && changer(a.id, s)}
                    className={`min-h-14 cursor-pointer rounded-xl border-2 px-1 text-base font-semibold sm:text-lg ${
                      a.statut === s
                        ? "border-action bg-action text-white"
                        : "border-bord bg-white hover:border-action"
                    }`}
                  >
                    {STATUTS[s]}
                  </button>
                ))}
              </div>
            )}
            {erreur === a.id && (
              <p
                role="alert"
                className="mt-2 text-lg font-semibold text-alerte"
              >
                Le statut n'a pas changé. Réessayez.
              </p>
            )}
          </li>
        );
      })}
    </ul>
  );
}
