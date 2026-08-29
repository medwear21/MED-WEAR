<?php
/**
 * MEED WEAR — admin/wilayas.php
 * Edit delivery fees per wilaya (58 fixed rows — no add/delete,
 * since the list matches Algeria's administrative divisions).
 */

declare(strict_types=1);

require __DIR__ . '/includes/auth.php';
admin_require_login();

$pdo = meedwear_db();
$saved = false;

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    csrf_check();

    $fees = $_POST['fee'] ?? [];
    $stmt = $pdo->prepare('UPDATE wilayas SET delivery_fee = ? WHERE id = ?');

    $pdo->beginTransaction();
    foreach ($fees as $id => $fee) {
        $stmt->execute([max(0, (int) $fee), (int) $id]);
    }
    $pdo->commit();
    $saved = true;
}

$wilayas = $pdo->query('SELECT id, name_fr, delivery_fee FROM wilayas ORDER BY id ASC')->fetchAll();

$pageTitle = 'Wilayas';
$activeNav = 'wilayas';
require __DIR__ . '/includes/header.php';
?>

<div class="admin-toolbar">
    <h1>Frais de livraison par wilaya</h1>
</div>

<?php if ($saved): ?>
    <p class="admin-alert admin-alert-success">Frais de livraison mis à jour.</p>
<?php endif; ?>

<form method="post" class="admin-form">
    <?= csrf_field() ?>
    <table class="admin-table">
        <thead>
            <tr><th>#</th><th>Wilaya</th><th>Frais (DA)</th></tr>
        </thead>
        <tbody>
            <?php foreach ($wilayas as $w): ?>
            <tr>
                <td><?= (int) $w['id'] ?></td>
                <td><?= htmlspecialchars($w['name_fr']) ?></td>
                <td>
                    <input type="number" min="0" step="1"
                           name="fee[<?= (int) $w['id'] ?>]"
                           value="<?= (int) $w['delivery_fee'] ?>">
                </td>
            </tr>
            <?php endforeach; ?>
        </tbody>
    </table>
    <button type="submit" class="btn-primary">Enregistrer les frais</button>
</form>

<?php require __DIR__ . '/includes/footer.php'; ?>
