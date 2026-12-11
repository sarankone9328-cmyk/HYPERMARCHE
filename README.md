# HyperMarché Horizon Commercial

Application web de gestion de caisse, de produits, de stock, de factures et d'historique pour un hypermarché.

## Structure

```text
HYPERMARCHE/
├── index.html
├── assets/
│   ├── css/
│   │   └── style.css
│   ├── js/
│   │   ├── app.js
│   │   ├── dashboard.js
│   │   ├── products.js
│   │   ├── stocks.js
│   │   ├── sales.js
│   │   └── invoices.js
│   └── images/
├── database/
│   └── database.sql
├── README.md
└── package.json
```

## Organisation JavaScript

- `app.js` contient les données locales, les helpers communs, la navigation et l'initialisation.
- `dashboard.js` contient les indicateurs et graphiques du tableau de bord.
- `products.js` contient les produits, catégories et marques.
- `stocks.js` contient les mouvements et les alertes de stock.
- `sales.js` contient le panier et l'enregistrement des ventes.
- `invoices.js` contient les factures, l'aperçu A4 et l'impression.

L'application utilise actuellement `localStorage` dans le navigateur. Le fichier `database/database.sql` décrit le schéma MySQL/MariaDB prévu pour une future connexion à un backend.

## Démarrage

Ouvrez `index.html` avec Live Server ou un autre serveur web local :

```powers
python -m http.server 8080
```

Puis ouvrez `http://localhost:8080/`.
