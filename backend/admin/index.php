<?php
/**
 * MEED WEAR — admin/index.php
 * Product list (the CRUD "R" + entry points to C/U/D).
 */

declare(strict_types=1);

require __DIR__ . '/includes/auth.php';
admin_require_login();

$pdo = meedwear_db();
$products = $pdo->query(
    'SELECT id, image_path, tag, price, name_fr, is_active, sort_order
     FROM products
     ORDER BY sort_order ASC, id ASC'
)->fetchAll();

$pageTitle = 'Produits';
$activeNav = 'products';
require __DIR__ . '/includes/header.php';
?>

<div class="admin-toolbar">
    <h1>Produits</h1>
    <a href="product_edit.php" class="btn-primary">+ Nouveau produit</a>
</div>

<?php if (!empty($_GET['deleted'])): ?>
    <p class="admin-alert admin-alert-success">Produit supprimé.</p>
<?php endif; ?>
<?php if (!empty($_GET['saved'])): ?>
    <p class="admin-alert admin-alert-success">Produit enregistré.</p>
<?php endif; ?>

<table class="admin-table">
    <thead>
        <tr>
            <th>Photo</th>
            <th>ID</th>
            <th>Nom (FR)</th>
            <th>Prix</th>
            <th>Statut</th>
            <th></th>
        </tr>
    </thead>
    <tbody>
        <?php foreach ($products as $p): ?>
        <tr>
            <td><img class="admin-thumb" src="../<?= htmlspecialchars($p['image_path']) ?>" alt=""></td>
            <td><code><?= htmlspecialchars($p['id']) ?></code></td>
            <td><?= htmlspecialchars($p['name_fr']) ?></td>
            <td><?= number_format((float) $p['price'], 0, ',', ' ') ?> DA</td>
            <td>
                <?php if ($p['is_active']): ?>
                    <span class="badge badge-on">Actif</span>
                <?php else: ?>
                    <span class="badge badge-off">Masqué</span>
                <?php endif; ?>
            </td>
            <td class="admin-table-actions">
                <a href="product_edit.php?id=<?= urlencode($p['id']) ?>">Modifier</a>
                <form method="post" action="product_delete.php"
                      onsubmit="return confirm('Supprimer ce produit ?');">
                    <?= csrf_field() ?>
                    <input type="hidden" name="id" value="<?= htmlspecialchars($p['id']) ?>">
                    <button type="submit" class="link-danger">Supprimer</button>
                </form>
            </td>
        </tr>
        <?php endforeach; ?>

        <?php if (!$products): ?>
        <tr><td colspan="6">Aucun produit pour l'instant.</td></tr>
        <?php endif; ?>
    </tbody>
</table>

<?php require __DIR__ . '/includes/footer.php'; ?>
