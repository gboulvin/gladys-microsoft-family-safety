# Microsoft Family Safety

Temps d'écran Windows et Xbox de vos enfants, lu depuis Microsoft Family Safety (cloud).

## Installation

1. Dans Gladys, ouvrez **Intégrations**, puis le store des intégrations externes.
2. Cherchez **Microsoft Family Safety** et cliquez sur **Installer**.
3. Attendez que le conteneur démarre : l'intégration apparaît dans la liste.

## Configuration

Microsoft ne propose pas d'API Family Safety officielle : l'intégration se connecte comme l'application mobile Family Safety, avec un **jeton de rafraîchissement** OAuth du compte Microsoft **parent** (celui qui gère le groupe famille sur https://account.microsoft.com/family).

1. Connectez-vous au compte parent via la page de connexion de l'application mobile Microsoft et gardez le `code` de l'adresse de redirection.
2. Échangez-le contre un jeton de rafraîchissement (la bibliothèque communautaire `pyfamilysafety`, utilisée par l'intégration Home Assistant, documente la procédure).
3. Collez le jeton dans le champ **Jeton de rafraîchissement**, enregistrez, puis cliquez sur **Tester la connexion**.

Microsoft renouvelle le jeton à chaque lecture : l'intégration conserve le nouveau dans son volume privé `/data`. Si Microsoft le refuse (mot de passe changé, jeton inutilisé trop longtemps), générez-en un nouveau. Autres réglages : **Intervalle de rafraîchissement** (60 s minimum) et **Seuil de temps faible** (minutes restantes sous lesquelles le déclencheur « Temps d'écran bientôt épuisé » se produit).

## Utilisation

Lancez une recherche d'appareils dans Gladys : un appareil par enfant apparaît, avec deux fonctions en lecture seule, en minutes : **Temps d'écran aujourd'hui** et **Temps d'écran restant aujourd'hui** (seulement si une limite quotidienne existe). L'historique est conservé : vous pouvez le tracer.

## Scènes et tableaux de bord

**Déclencheurs**

- _Limite de temps d'écran atteinte_ : un enfant a utilisé tout le temps autorisé du jour (variables : nom, minutes utilisées).
- _Temps d'écran bientôt épuisé_ : il reste moins de temps que le seuil configuré (variable : minutes restantes).

Ils se produisent une fois par transition et se filtrent par enfant. Rien n'est émis à la première lecture après un démarrage.

**Actions**

- _Rafraîchir le temps d'écran_ : lit le cloud maintenant (sortie : enfants trouvés).
- _Lire le temps d'écran d'un enfant_ : sorties : minutes utilisées, minutes restantes (-1 sans limite) et présence d'une limite.

**Widget** _Temps d'écran_ : temps utilisé par chaque enfant (vert, orange quand il reste peu, rouge à la limite) et un bouton de rafraîchissement.

## Limites

Lecture seule pour l'instant : l'intégration ne bloque pas les appareils et ne modifie pas les autorisations. Elle repose sur des points d'accès non officiels que Microsoft peut changer.

## Aide

Une question ou un problème ? Posez-la sur le [forum de la communauté Gladys](https://community.gladysassistant.com) ou ouvrez une issue sur le [dépôt GitHub](https://github.com/gboulvin/gladys-microsoft-family-safety/issues).
