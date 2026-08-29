<?php
/**
 * MEED WEAR — admin/orders.php
 * Orders placed through api/order.php: list + status update.
 * Read-heavy page; the only write is the status dropdown.
 */

declare(strict_types=1);

require __DIR__ . '/includes/auth.php';
admin_require_login();

$pdo = meedwear_db();

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    csrf_check();
    $orderId = (int) ($_POST['order_id'] ?? 0);
    $status  = (string) ($_POST['status'] ?? '');
    if (in_array($status, ['new', 'confirmed', 'shipped', 'cancelled'], true) && $orderId) {
        $pdo->prepare('UPDATE orders SET status = ? WHERE id = ?')->execute([$status, $orderId]);
    }
    header('Location: orders.php');
    exit;
}

$orders = $pdo->query(
    'SELECT o.id, o.order_ref, o.nom, o.prenom, o.telephone, o.total, o.status, o.created_at,
            w.name_fr AS wilaya_name
     FROM orders o
     LEFT JOIN wilayas w ON w.id = o.wilaya_id
     ORDER BY o.created_at DESC
     LIMIT 200'
)->fetchAll();

$pageTitle = 'Commandes';
$activeNav = 'orders';
require __DIR__ . '/includes/header.php';
?>

<div class="admin-toolbar">
    <h1>Commandes <small>(200 dernières)</small></h1>
</div>

<table class="admin-table">
    <thead>
        <tr><th>Réf.</th><th>Client</th><th>Wilaya</th><th>Téléphone</th><th>Total</th><th>Date</th><th>Statut</th></tr>
    </thead>
    <tbody>
        <?php foreach ($orders as $o): ?>
        <tr>
            <td><code><?= htmlspecialchars($o['order_ref']) ?></code></td>
            <td><?= htmlspecialchars($o['prenom'] . ' ' . $o['nom']) ?></td>
            <td><?= htmlspecialchars($o['wilaya_name'] ?? '—') ?></td>
            <td><?= htmlspecialchars($o['telephone']) ?></td>
            <td><?= number_format((float) $o['total'], 0, ',', ' ') ?> DA</td>
            <td><?= htmlspecialchars(date('d/m/Y H:i', strtotime($o['created_at']))) ?></td>
            <td>
                <form method="post" class="admin-inline-form">
                    <?= csrf_field() ?>
                    <input type="hidden" name="order_id" value="<?= (int) $o['id'] ?>">
                    <select name="status" onchange="this.form.submit()">
                        <?php foreach (['new' => 'Nouvelle', 'confirmed' => 'Confirmée', 'shipped' => 'Expédiée', 'cancelled' => 'Annulée'] as $val => $label): ?>
                            <option value="<?= $val ?>" <?= $o['status'] === $val ? 'selected' : '' ?>><?= $label ?></option>
                        <?php endforeach; ?>
                    </select>
                </form>
            </td>
        </tr>
        <?php endforeach; ?>
        <?php if (!$orders): ?>
        <tr><td colspan="7">Aucune commande pour l'instant.</td></tr>
        <?php endif; ?>
    </tbody>
</table>

<?php require __DIR__ . '/includes/footer.php'; ?>
