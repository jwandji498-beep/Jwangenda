# Jwangenda

**L'agenda gratuit pour les études et le travail.** Cours, travail, repas, sport : une seule semaine. Le compte est facultatif, ça marche sans internet, et il te suit du téléphone à l'ordinateur.

### [Ouvrir l'application](https://jwangenda.jwandji498.workers.dev/)

Pas envie de partir de zéro ? Touche « Voir un exemple déjà rempli » sur la page d'accueil. L'exemple a son propre tiroir : il ne touche jamais à tes vraies données.

| Étudiant | Emploi du temps | Équipe |
|---|---|---|
| ![Accueil étudiant](capture-etudiant.png) | ![Emploi du temps de la semaine](capture-semaine.png) | ![Horaire d'équipe](capture-equipe.png) |

## Ce que ça fait

**L'accueil prend la couleur de ta journée.** Ta journée tient sur une ligne, l'étoile avance avec l'heure, et le haut de la page change de couleur selon ce que tu fais.

**Tu écris, c'est compris.** « Examen de calcul vendredi 13h30 », « 95 en mathématiques », « Absent hier en physique », « Basket tous les mardis 19h à 20h30 » ou « 24,50 $ épicerie » vont au bon endroit. Aucun serveur, aucune intelligence artificielle : ce tri se fait dans la page.

**Pour les études** : emploi du temps complet avec les conflits et les trous, import et export de calendriers `.ics`, devoirs, examens avec compte à rebours, plan de révision placé dans les trous de la semaine, fiches à répétition espacée, moyennes en pourcentage, sur 20 ou sur 4,33, et la note qu'il faut à l'examen final.

**Pour le travail** : horaire d'équipe avec heures, coût et points à vérifier, congés, comptes rendus de réunion, listes d'ouverture et de fermeture, projets, pointeuse et paie estimée, soumissions et factures avec TPS et TVQ, stock, kilométrage, contacts.

**Pour tout le monde** : budget avec limites, habitudes, objectifs, notes, Pomodoro, partage de sa semaine par lien ou en image.

**Sur tous tes appareils** : connecte-toi avec Google, un e-mail ou un numéro de téléphone, ou relie-les en scannant un carré. Ils restent à jour tout seuls.

**Avec ton groupe** : un lien, et tout le monde entre. Vous voyez les moments où tout le monde est libre, et vous vous parlez au même endroit : messages, emojis, autocollants, vocaux, photos, documents, sondages, appels audio et vidéo jusqu'à six. Un examen ou une réunion partagés entrent dans l'agenda de chacun d'un toucher.

**Entre campus** : tu publies la fiche de ton groupe, les autres demandent à le rejoindre et c'est toi qui réponds. Il y a aussi les annonces entre étudiants (logement, livres, trajets, coup de main), et un coin pour la [communauté camerounaise](https://jwangenda.jwandji498.workers.dev/etudiants-camerounais).

**À ton goût** : un motif ou une photo à toi derrière ton agenda. La photo reste sur ton appareil.

**Des rappels même quand l'application est fermée** : avant un cours, avant le travail, et un résumé de ta journée si tu le veux.

## Vie privée

Compte facultatif, aucun cookie, aucun traceur. Les données sont dans le `localStorage` du navigateur, avec une copie automatique par jour d'utilisation. Une semaine partagée voyage dans le lien lui-même, après le `#`, une partie que le navigateur n'envoie jamais au serveur. Une politique de sécurité (CSP) empêche la page d'envoyer des données ailleurs que chez son petit serveur.

Ce serveur ne sert que si tu allumes une option. Pour les rappels, il garde seulement des heures. Pour relier deux appareils ou rejoindre un groupe, il garde un paquet chiffré sur ton appareil (AES-256, clé tirée d'un code qui n'est jamais envoyé) : il ne peut pas le lire. Les messages, les vocaux et les documents d'un groupe sont chiffrés de la même façon. Un appel va d'un appareil à l'autre. Quand deux réseaux ne se trouvent pas, la voix fait un détour par ce serveur, toujours chiffrée, et il ne garde rien. Une fiche ou une annonce sur le réseau entre campus, elle, est publique : tout le monde peut la lire. Un compte par e-mail ou téléphone garde ce code chiffré avec le mot de passe. Seule exception : avec la connexion Google, le serveur garde le code lui-même. Son code source est public : [jwangenda-rappels](https://github.com/jwandji498-beep/jwangenda-rappels).

## Technique

| | |
|---|---|
| Architecture | Un seul `index.html` lisible et commenté, sans bibliothèque ni étape de compilation |
| Hors ligne | `sw.js` garde une copie et propose la mise à jour quand le site change |
| Navigateurs | Écrit pour Chrome 80 et plus, Safari 14 et plus, Firefox récent |
| Accessibilité | Clavier, lecteurs d'écran, texte agrandi à 130 %, mouvements réduits, thème sombre ; vérifiée avec axe sur toutes les pages |
| Taille | Environ 490 Ko à télécharger la première fois, polices comprises, puis plus rien |
| Langues | Français et anglais |

Polices : [Gabarito](https://fonts.google.com/specimen/Gabarito) et [Familjen Grotesk](https://fonts.google.com/specimen/Familjen+Grotesk) (licence OFL). Icônes : [Lucide](https://lucide.dev) (licence ISC). Noms des emojis : [Emojibase](https://emojibase.dev) (licence MIT).

## À propos

Conçu et développé par **Junior Wandji**, étudiant en génie informatique à l'Université Laval, à Québec. Tu veux un site rapide et bilingue pour ton commerce ? Écris-moi sur [WhatsApp](https://wa.me/14185075656) ou à [jwandji498@gmail.com](mailto:jwandji498@gmail.com).

## English

**Jwangenda** is a free planner for school and work: classes, work, meals and sport in one week. No account needed, it works offline, and it follows you from your phone to your computer. The home page takes on the colour of what you are doing, you can type "Calculus exam Friday 1:30pm" and it files itself, students get spaced-repetition flashcards and study plans, and managers get a team schedule with hours, cost and conflicts. Your group talks in the same place: messages, voice messages, documents, polls, and audio or video calls for up to six. Students can also find groups on their campus and elsewhere, and ask to join.

**[Open the app](https://jwangenda.jwandji498.workers.dev/)** and tap "Look at a filled-in example" to explore.

Built by **Junior Wandji**, computer engineering student at Université Laval, Quebec City. Want a website like this for your business? Write to me on [WhatsApp](https://wa.me/14185075656) or at [jwandji498@gmail.com](mailto:jwandji498@gmail.com).

© Junior Wandji, Québec, Canada. Tous droits réservés / All rights reserved.
