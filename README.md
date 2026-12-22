# Tempo · Finance durable

**Repérer une difficulté pendant le cours et vérifier l’effet d’une explication.** Tempo synchronise le support du professeur et les écrans des étudiants. Chacun peut demander un exemple sans prendre la parole. Le professeur voit les retours par page et peut proposer deux cas successifs sur la même notion.

![Vue professeur avec une demande d’exemple et une question sur la biodiversité](docs/professeur.png)

[Voir la vue étudiant sur mobile](docs/etudiant.png)

## Lancer la démonstration

Prérequis · Python 3.12, un navigateur récent et une connexion pour installer PyMuPDF. Git est facultatif si vous téléchargez et décompressez [l’archive](https://github.com/RodolphNeaimeh/tempo-classe/archive/refs/heads/main.zip).

```sh
git clone https://github.com/RodolphNeaimeh/tempo-classe.git
cd tempo-classe
python -m venv venv
```

Sur Windows, dans PowerShell

```powershell
venv\Scripts\python.exe -m pip install -r requirements.txt
venv\Scripts\python.exe app.py
```

Sur macOS ou Linux, utilisez `python3` si nécessaire pour créer l’environnement, puis

```sh
venv/bin/python -m pip install -r requirements.txt
venv/bin/python app.py
```

Ouvrez [la vue professeur](http://127.0.0.1:8000/) puis **Ouvrir la vue étudiant**. Placez les fenêtres côte à côte. Aucun compte, secret ou fichier de configuration requis. Quatre cas originaux sont inclus. Les compteurs démarrent à zéro.

## Essai guidé en 90 secondes

1. Dans [la vue étudiant](http://127.0.0.1:8000/eleve), choisissez **Un exemple, svp**. Demandez comment distinguer impact et dépendance. Modifiez votre retour pour voir le compteur se déplacer.
2. Côté professeur, repérez la question et sa page. Donnez un exemple, puis marquez la question comme traitée.
3. Lancez le **quiz express**. Côté étudiant, choisissez « Un impact ». Cliquez sur **Corriger** côté professeur. L’explication distingue l’effet du verger sur le vivant de son besoin de pollinisateurs.
4. Choisissez **Revoter sur un autre cas**. Cette fois, classez les rejets agricoles. Corrigez et comparez les fractions de bonnes réponses. Les participants peuvent différer entre les tours.
5. Cliquez sur **Terminer** pour reprendre la navigation. Revenez à la première page pour retrouver les retours. Arrêtez le serveur avec Ctrl+C.

## Utiliser le PDF de cours

Le support original reste hors du dépôt. Téléchargez-le depuis votre espace de stockage ou utilisez sa copie synchronisée. Relancez le serveur avec le chemin du fichier. Par exemple, sous Windows

```powershell
venv\Scripts\python.exe app.py "requirements/assignment.pdf"
```

Sur macOS ou Linux, utilisez `venv/bin/python app.py "/chemin/vers/cours.pdf"`. Le fichier reste sur le poste enseignant. Les navigateurs reçoivent les pages rendues en images. Cliquez sur une page pour l’agrandir, puis sur l’image pour lire un tableau en détail.

Le parcours suit les **numéros de pages du PDF de 25 pages**, couverture comprise. Les quiz sont associés à des plages fixes. Un autre PDF peut être affiché mais nécessitera de revoir ces associations.

| Pages | Notion travaillée |
| --- | --- |
| 1–6 | Seuil de publication et rapport dédié |
| 7–9 | Ressources humaines ESG |
| 10 | Éligibilité et alignement |
| 11–14 | Trajectoire climat |
| 15–19 | Risques physiques et de transition |
| 20–22 | Impacts et dépendances |
| 23–25 | Lecture critique et justification par une preuve |

Pour plusieurs appareils sur un réseau privé de confiance, ajoutez `--lan` à la commande. Le professeur conserve l’adresse 127.0.0.1. Les étudiants utilisent `http://ADRESSE_IP_DU_POSTE:8000/eleve`. Le pare-feu et le réseau doivent autoriser le port choisi, modifiable avec `--port 8080`. Ne pas exposer ce prototype sur Internet.

## Fonctionnement

- **Serveur** · `app.py` sert les fichiers statiques, l’API JSON et les pages PDF. PyMuPDF rend chaque page à la demande et conserve six images en cache. Ce choix évite les différences de lecteurs PDF mobiles.
- **Séance** · `classroom.py` sérialise les mises à jour sous verrou. Un numéro de version écarte les actions arrivées après un changement de page ou de tour. Les étudiants ne reçoivent ni la file de questions ni le corrigé avant sa publication.
- **Interface** · `static/` contient le HTML, le CSS et le JavaScript sans compilation. Chaque navigateur interroge le serveur environ toutes les 850 ms après réponse. Les actions partent immédiatement. Une présence expire après dix secondes sans contact. Les retours restent attachés à la page.
- **Pédagogie** · `lesson.py` et `practice.py` contiennent les cas, distracteurs et corrections rédigés pour le cours. Une règle donne la priorité aux blocages, puis aux demandes d’exemple. Le professeur décide de la suite. Aucun modèle d’IA ni service externe n’intervient.

## Vérifier

Depuis la racine, avec le Python de l’environnement virtuel (remplacez `python` par `venv\Scripts\python.exe` ou `venv/bin/python`)

```sh
python -m unittest -v
```

Les tests couvrent les votes simultanés de 30 participants, la confidentialité des réponses, les saisies invalides, les transitions et les deux tours. Le contrôle des 25 pages est ignoré en l’absence du fichier privé.

Pour reproduire les parcours navigateur et régénérer les captures de démonstration

```sh
python -m pip install playwright==1.55.0
python -m playwright install chromium
python demo_test.py
```

Avec Edge déjà installé sous Windows, remplacez l’installation de Chromium par `$env:BROWSER_CHANNEL="msedge"` dans PowerShell. Le script ouvre deux contextes distincts et répète le parcours avec le support si présent.

## Limites et suites

Une séance en mémoire par serveur. Le redémarrage efface les échanges. Un identifiant aléatoire par onglet suffit pour une démonstration mais une personne peut ouvrir plusieurs onglets. Les questions sont sans nom et leur contenu libre peut identifier leur auteur. Toute personne sur le poste hôte peut ouvrir la vue professeur. Sur le réseau autorisé, toutes les pages sont accessibles, y compris les solutions. Le transport HTTP est en clair.

Pour un déploiement institutionnel, les priorités seraient des salles authentifiées sous HTTPS, un contrôle de diffusion des corrigés, une version textuelle accessible des tableaux et un sélecteur Google Drive avec autorisations limitées. Un suivi par cohorte permettrait ensuite de comparer les deux tours à participation constante.