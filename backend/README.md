# MEED WEAR — Backend (PHP + MySQL)

Ce dossier contient le backend prêt à brancher sur le front-end déjà livré
(`index.html` / `style.css` / `script.js`). Tout a été testé de bout en bout
sur une instance MariaDB locale avant livraison (import du schéma, API
JSON, connexion admin, upload d'image, création/suppression de produit,
protection CSRF).

## 1. Arborescence

```
backend/
├── sql/schema.sql        Schéma complet + données de départ (produits,
│                          58 wilayas, codes promo, admin par défaut)
├── db.php                 Connexion PDO partagée (config par variables
│                          d'environnement)
├── api/
│   ├── products.php       GET — catalogue en JSON (remplace loadProducts())
│   ├── wilayas.php         GET — frais de livraison en JSON
│   └── order.php           POST — création de commande (totaux recalculés
│                            côté serveur, jamais fait confiance au client)
├── admin/
│   ├── login.php / logout.php
│   ├── index.php           Liste des produits
│   ├── product_edit.php    Créer / modifier un produit (+ upload photo)
│   ├── product_delete.php
│   ├── orders.php           Liste des commandes + changement de statut
│   ├── wilayas.php          Édition des frais de livraison
│   ├── promos.php           Codes promo (créer / activer / supprimer)
│   ├── media.php            Image d'accueil (hero) et autres médias uniques
│   ├── includes/            auth.php (session + CSRF), upload.php, header/footer
│   └── assets/admin.css     Reprend les variables CSS du site public
└── uploads/
    ├── products/            Photos produits (créé automatiquement)
    └── media/                Photos "site" (hero, etc.)
```

## 2. Installation

1. **Base de données**
   ```bash
   mysql -u root -e "CREATE DATABASE meedwear CHARACTER SET utf8mb4;"
   mysql -u root -e "CREATE USER 'meedwear'@'localhost' IDENTIFIED BY 'CHANGE_ME';"
   mysql -u root -e "GRANT ALL PRIVILEGES ON meedwear.* TO 'meedwear'@'localhost';"
   mysql -u root meedwear < sql/schema.sql
   ```
   Le fichier seed déjà les 2 produits, les 58 wilayas, 3 codes promo et un
   compte admin (voir §3).

2. **Configuration** — variables d'environnement (ou modifiez les valeurs
   par défaut tout en haut de `db.php`) :
   ```
   DB_HOST=127.0.0.1
   DB_NAME=meedwear
   DB_USER=meedwear
   DB_PASS=CHANGE_ME
   DB_PORT=3306
   ```

3. **Extensions PHP requises** : `pdo_mysql`, `mbstring`, `fileinfo`
   (toutes standard sur un hébergement mutualisé classique).

4. **Placez le dossier `backend/` à la racine du site**, à côté de
   `index.html`, de sorte que `backend/uploads/...` corresponde aux chemins
   `image_path` stockés en base (`uploads/products/xxx.jpg`). Si vous
   préférez une autre disposition, ajustez les chemins dans
   `admin/includes/upload.php` et dans le schéma.

5. **Permissions** : `backend/uploads/` doit être accessible en écriture
   par le serveur web (`chmod 755` + propriétaire `www-data` ou équivalent).

## 3. Connexion admin par défaut

```
URL       : /backend/admin/login.php
Identifiant : admin
Mot de passe : ChangeMe123!
```

**Changez ce mot de passe immédiatement.** Il n'y a pas encore d'écran
"changer le mot de passe" — régénérez un hash et mettez à jour la base :
```bash
php -r 'echo password_hash("votre-nouveau-mot-de-passe", PASSWORD_DEFAULT);'
```
```sql
UPDATE admin_users SET password_hash = '...' WHERE username = 'admin';
```

## 4. Brancher le front-end existant

Trois changements dans `script.js`, chacun isolé à une seule fonction —
rien d'autre ne bouge :

- **Produits** — dans `loadProducts()` :
  ```js
  function loadProducts() {
      return fetch('backend/api/products.php').then(function (r) { return r.json(); });
  }
  ```
- **Wilayas** — remplacez le tableau statique `let WILAYAS = [...]` par un
  appel à `backend/api/wilayas.php` au démarrage (même logique que
  `loadProducts()`).
- **Commande** — dans `initCheckout()`, après la validation du formulaire,
  ajoutez un `fetch('backend/api/order.php', { method: 'POST', ... })`
  avec le même payload que celui envoyé à EmailJS ; utilisez la
  `orderRef` retournée dans le message de confirmation. Vous pouvez garder
  l'envoi EmailJS en parallèle (notification) ou le retirer une fois la
  base de données en place.

Le HTML n'a pas besoin de changer : les commentaires déjà présents dans
`index.html` (zones `#productGrid`, image hero, miniatures du bundle,
modal) indiquent où chaque donnée dynamique se branche.

## 5. Sécurité — ce qui est déjà en place

- Mots de passe admin hashés (`password_hash`/`password_verify`), jamais
  en clair.
- CSRF sur tous les formulaires admin (`csrf_field()` / `csrf_check()`).
- Requêtes SQL 100 % préparées (`PDO::ATTR_EMULATE_PREPARES => false`).
- Upload d'image : vérification du type MIME réel (pas juste
  l'extension), taille max 5 Mo, nom de fichier aléatoire (pas de nom
  fourni par l'utilisateur écrit sur le disque).
- `api/order.php` recalcule tous les prix et remises côté serveur — un
  total falsifié envoyé par le client est ignoré.

## 6. Prochaines étapes possibles (non incluses)

- Écran "changer le mot de passe" dans l'admin.
- Export CSV des commandes.
- Notifications email/SMS à la création d'une commande (au-delà d'EmailJS
  côté client).
- HTTPS obligatoire en production (`'secure' => true` dans
  `admin/includes/auth.php` une fois le certificat en place).
