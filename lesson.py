"""Original teaching prompts keyed to PDF page numbers."""

from practice import FOLLOW_UP


LESSONS = {
    4: ("Le seuil de publication", "Un fonds gère 620 M€. Que prévoit le cours ?",
        ["Une publication facultative", "Un rapport dédié", "Un bilan tous les cinq ans"], 1,
        "620 M€ dépasse le seuil de 500 M€ présenté pour les fonds. Distinguez le rapport du fonds de celui de la société de gestion."),
    7: ("Les moyens internes", "Quelle donnée permet de mesurer les moyens humains consacrés à l’ESG ?",
        ["La part des postes en équivalent temps plein", "Le rendement annuel", "Le nombre de clients"], 0,
        "Les équivalents temps plein rendent comparables des équipes aux horaires différents. Deux mi-temps représentent un poste."),
    10: ("La taxonomie européenne", "Un investissement éligible est-il forcément aligné ?",
         ["Oui", "Seulement au-delà de 500 M€", "Non"], 2,
         "L’éligibilité indique que l’activité entre dans le champ de la taxonomie. L’alignement exige aussi de satisfaire les critères."),
    11: ("La trajectoire climat", "Quel premier horizon chiffré le tableau indique-t-il ?",
         ["2030", "2045", "2050"], 0,
         "Distinguez la première cible de 2030 et les révisions tous les cinq ans jusqu’en 2050."),
    15: ("Les risques ESG", "Une usine est inondée. Quel risque se matérialise ?",
         ["Un risque de transition", "Un risque physique", "Un risque de contentieux"], 1,
         "L’eau endommage directement le site. Une nouvelle norme qui impose des travaux illustrerait un risque de transition."),
    20: ("Impact ou dépendance ?", "Un verger a besoin des pollinisateurs pour produire. Que décrit ce lien ?",
         ["Un impact", "Un vote", "Une dépendance"], 2,
         "La production dépend du vivant. Dans le sens inverse, un pesticide qui nuit aux insectes représente un impact du verger."),
    23: ("Lire un rapport", "Un rapport mentionne le climat sans cible. Comment documenter cette réponse dans la grille ?",
         ["Oui, sans justification", "Partiel, avec la page et la cible manquante", "Non, sans citation"], 1,
         "Citez la page, puis séparez la mention du thème de la preuve mesurable. Une intention seule ne constitue pas une cible."),
}

SAMPLE = [
    ("Deux sens, un même lien", "Un verger dépend des insectes pour sa production. Ses pratiques influencent aussi les populations d'insectes.", "Dessinez deux flèches entre le verger et les pollinisateurs. Que signifie chaque sens ?", 20),
    ("Un fonds de 620 M€", "Une société gère deux fonds, l'un de 420 M€ et l'autre de 620 M€. Le seuil étudié en cours est de 500 M€.", "Repérez le fonds qui franchit le seuil. Quelle publication lui associer ?", 4),
    ("Une usine au bord du fleuve", "Une crue interrompt la production. L'année suivante, une nouvelle norme impose des investissements.", "Comparez les causes des deux dépenses. Sont-elles de même nature ?", 15),
    ("Des mots aux preuves", "Le rapport annonce une ambition climatique mais ne précise ni l'année de référence ni la cible à atteindre.", "Comment justifier votre appréciation dans une grille d'analyse ?", 23),
]


def lesson(page, sample, attempt=1):
    index = SAMPLE[page - 1][3] if sample else max(k for k in LESSONS if k <= max(page, 4))
    return (FOLLOW_UP if attempt == 2 else LESSONS)[index]
