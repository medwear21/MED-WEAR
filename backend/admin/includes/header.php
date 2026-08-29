<?php
/**
 * Expects $pageTitle to be set before including this file.
 * Call admin_require_login() before including this (pages already
 * do, right after requiring includes/auth.php).
 */
?>
<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title><?= htmlspecialchars($pageTitle ?? 'Admin') ?> — MEED WEAR Admin</title>
    <link rel="stylesheet" href="assets/admin.css">
</head>
<body>
<div class="admin-shell">
    <aside class="admin-sidebar">
        <div class="admin-logo">MEED WEAR <span>Admin</span></div>
        <nav>
            <a href="index.php" class="<?= ($activeNav ?? '') === 'products' ? 'active' : '' ?>">Produits</a>
            <a href="orders.php" class="<?= ($activeNav ?? '') === 'orders' ? 'active' : '' ?>">Commandes</a>
            <a href="wilayas.php" class="<?= ($activeNav ?? '') === 'wilayas' ? 'active' : '' ?>">Wilayas</a>
            <a href="promos.php" class="<?= ($activeNav ?? '') === 'promos' ? 'active' : '' ?>">Codes promo</a>
            <a href="media.php" class="<?= ($activeNav ?? '') === 'media' ? 'active' : '' ?>">Médias du site</a>
        </nav>
        <div class="admin-sidebar-foot">
            <span><?= htmlspecialchars($_SESSION['admin_username'] ?? '') ?></span>
            <a href="logout.php">Déconnexion</a>
        </div>
    </aside>

    <main class="admin-main">
