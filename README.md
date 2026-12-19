# Nos plantes

Application Android d'entretien des plantes d'intérieur du foyer.

- Photo d'une plante et reconnaissance de l'espèce (Pl@ntNet).
- Suivi de l'arrosage, de l'engrais et du rempotage, avec historique et prénom de la personne.
- Photo du mois pour chaque plante, avec un bilan guidé et la comparaison avec la photo précédente.
- Astuces par plante (fiche intégrée pour une quarantaine de plantes courantes) et astuces maison du foyer.
- Synchronisation en temps réel entre tous les téléphones du foyer (Firebase).
- Notification chaque matin vers 9 h : plantes à arroser et photos du mois à prendre.

## Installer l'APK

1. Ouvrez la page **Releases** de ce dépôt sur le téléphone et téléchargez le dernier fichier `nos-plantes-vN.apk`.
2. Ouvrez le fichier. Android demande d'autoriser l'installation depuis cette source : acceptez.
3. Les nouvelles versions s'installent par-dessus l'ancienne, sans perdre les données.

## Configuration, une seule fois pour tout le foyer

### 1. Clé Pl@ntNet (reconnaissance, gratuite, 500 photos par jour)

1. Créez un compte sur https://my.plantnet.org
2. Dans votre compte, ouvrez **Settings** puis copiez votre **API key**.

### 2. Projet Firebase (synchronisation, gratuit)

1. Sur https://console.firebase.google.com, créez un projet (par exemple `nos-plantes`). Google Analytics n'est pas nécessaire.
2. **Authentication** → Commencer → **Méthode de connexion** → **Anonyme** → Activer.
3. **Firestore Database** → Créer une base de données → emplacement en Europe → mode production.
   Dans l'onglet **Règles**, remplacez tout par ce texte puis **Publiez** :

   ```
   rules_version = '2';
   service cloud.firestore {
     match /databases/{database}/documents {
       match /{document=**} {
         allow read, write: if request.auth != null;
       }
     }
   }
   ```
4. Roue dentée → **Paramètres du projet** → onglet **Général** : notez l'**ID du projet** (ex. `plantes-b93fb`) et la **Clé API Web** (commence par `AIza`).

### 3. Dans l'app

- **Premier téléphone** : roue dentée → Configuration manuelle → collez la clé Pl@ntNet, l'ID du projet et la clé API Web Firebase → Enregistrer. Puis « Copier le code de ce téléphone » et envoyez ce code aux autres membres du foyer (SMS, messagerie).
- **Autres téléphones** : installez l'APK, roue dentée → collez le code du foyer → « Utiliser le code collé ».

### Le plus simple (v10)

- **Premier lancement** : « Scanner le QR code » ou « J'ai reçu un code par message » pour rejoindre un foyer. « Créer notre foyer » ouvre un assistant pas à pas avec des liens directs vers la console Firebase (projet, connexion anonyme, Firestore, identifiant et clé API Web) et vérifie la connexion.
- **Foyer pour des amis** : Réglages → Inviter → « Créer un foyer pour des amis ». Leur liste de plantes est séparée (`foyers/<id>/…`) mais hébergée sur le même projet Firebase. Ils n'ont qu'à scanner le QR code.
- **Saisons, météo, base de plantes** : Réglages → « Saisons, météo et base de plantes ». Météo gratuite Open-Meteo (seule la position de la ville choisie est envoyée). Clé Perenual facultative (gratuite sur perenual.com).

## Notes

- Les photos sont réduites (1024 px) et stockées dans Firestore, ce qui tient largement dans l'offre gratuite.
- Le code du foyer donne accès aux données des plantes : ne le partagez qu'avec le foyer.
- Les rappels quotidiens se basent sur ce que le téléphone a vu à la dernière ouverture de l'app.
- La clé de signature (`app/plantes.keystore`) est dans le dépôt pour que chaque version s'installe par-dessus la précédente. Gardez ce dépôt privé.

## Compilation

Chaque envoi sur `main` compile l'APK avec GitHub Actions et publie une nouvelle version dans Releases.
