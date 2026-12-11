CREATE DATABASE IF NOT EXISTS hypermarche_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE hypermarche_db;

-- Table des informations de l'entreprise
CREATE TABLE entreprise (
    id INT PRIMARY KEY DEFAULT 1,
    nom VARCHAR(150) NOT NULL,
    adresse VARCHAR(255) NOT NULL,
    telephone VARCHAR(50) NOT NULL,
    email VARCHAR(100) NOT NULL,
    rccm VARCHAR(100),
    devise VARCHAR(20) DEFAULT 'FCFA',
    pied_facture TEXT,
    logo_url LONGTEXT
);

-- Table des catégories
CREATE TABLE categories (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nom VARCHAR(100) NOT NULL UNIQUE,
    icone VARCHAR(50) DEFAULT 'fa-box',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Table des produits
CREATE TABLE produits (
    id INT AUTO_INCREMENT PRIMARY KEY,
    code_barre VARCHAR(50) UNIQUE,
    nom VARCHAR(150) NOT NULL,
    categorie_id INT NOT NULL,
    marque VARCHAR(100) NOT NULL,
    description TEXT,
    prix_achat DECIMAL(10, 2) NOT NULL,
    prix_vente DECIMAL(10, 2) NOT NULL,
    quantite_stock INT NOT NULL DEFAULT 0,
    seuil_alerte INT NOT NULL DEFAULT 10,
    date_enregistrement DATE NOT NULL,
    FOREIGN KEY (categorie_id) REFERENCES categories(id) ON DELETE RESTRICT
);

-- Table des ventes / factures
CREATE TABLE factures (
    id INT AUTO_INCREMENT PRIMARY KEY,
    numero_facture VARCHAR(30) NOT NULL UNIQUE,
    date_vente DATETIME DEFAULT CURRENT_TIMESTAMP,
    caissier VARCHAR(100) NOT NULL,
    mode_paiement ENUM('Espèces', 'Carte', 'Mobile') NOT NULL,
    total_ht DECIMAL(12, 2) NOT NULL,
    tva DECIMAL(12, 2) NOT NULL,
    total_ttc DECIMAL(12, 2) NOT NULL
);

-- Détails des lignes de facture (fige le prix au moment de la vente)
CREATE TABLE facture_lignes (
    id INT AUTO_INCREMENT PRIMARY KEY,
    facture_id INT NOT NULL,
    produit_id INT NULL,
    designation_produit VARCHAR(150) NOT NULL,
    quantite INT NOT NULL,
    prix_unitaire_vente DECIMAL(10, 2) NOT NULL,
    sous_total DECIMAL(12, 2) NOT NULL,
    FOREIGN KEY (facture_id) REFERENCES factures(id) ON DELETE CASCADE,
    FOREIGN KEY (produit_id) REFERENCES produits(id) ON DELETE SET NULL
);

-- Table des mouvements de stock
CREATE TABLE mouvements_stock (
    id INT AUTO_INCREMENT PRIMARY KEY,
    produit_id INT NOT NULL,
    type_mouvement ENUM('ENTREE', 'SORTIE') NOT NULL,
    quantite INT NOT NULL,
    motif VARCHAR(255),
    date_mouvement DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (produit_id) REFERENCES produits(id) ON DELETE CASCADE
);

-- Table d'audit / historiques
CREATE TABLE historiques (
    id INT AUTO_INCREMENT PRIMARY KEY,
    date_operation DATETIME DEFAULT CURRENT_TIMESTAMP,
    type_operation ENUM('Vente', 'Entrée', 'Sortie', 'Modification', 'Suppression') NOT NULL,
    utilisateur VARCHAR(100) NOT NULL,
    details TEXT NOT NULL
);
