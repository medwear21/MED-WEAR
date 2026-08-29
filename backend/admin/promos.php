<?php
/**
 * MEED WEAR — admin/promos.php
 * Simple CRUD for promo codes (add, toggle active, delete) — all
 * on one page since the table is small and edits are infrequent.
 */

declare(strict_types=1);

require __DIR__ . '/includes/auth.php';
admin_require_login();

$pdo = meedwear_db();
$errors = [];

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    csrf_check();
    $action = (string) ($_POST['action'] ?? '');

    if ($action === 'create') {
        $code  = strtoupper(trim((string) ($_POST['code'] ?? '')));
        $type  = ($_POST['type'] ?? '') === 'fixed' ? 'fixed' : 'percent';
        $value = (float) ($_POST['value'] ?? 0);

        if (!preg_match('/^[A-Z0-9]{3,40}$/', $code)) {
            $errors[] = 'Code invalide (lettres/chiffres, 3 à 40 caractères).';
        } elseif ($value <= 0) {
            $errors[] = 'La valeur doit être positive.';
        } else {
            $pdo->prepare(
                'INSERT INTO promo_codes (code, type, value, is_active) VALUES (?, ?, ?, 1)
                 ON DUPLICATE KEY UPDATE type = VALUES(type), value = VALUES(value), is_active = 1'
            )->execute([$code, $type, $value]);
        }
    } elseif ($action === 'toggle') {
        $pdo->prepare('UPDATE promo_codes SET is_active = 1 - is_active WHERE code = ?')
            ->execute([(string) ($_POST['code'] ?? '')]);
    } elseif ($action === 'delete') {
        $pdo->prepare('DELETE FROM promo_codes WHERE code = ?')
            ->execute([(string) ($_POST['code'] ?? '')]);
    }
}

$promos = $pdo->query('SELECT code, type, value, is_active FROM promo_codes ORDER BY code ASC')->fetchAll();

$pageTitle = 'Codes promo';
$activeNav = 'promos';
require __DIR__ . '/includes/header.php';
?>

<div class="admin-toolbar">
    <h1>Codes promo</h1>
</div>

<?php foreach ($errors as $err): ?>
    <p class="admin-alert admin-alert-error"><?= htmlspecialchars($err) ?></p>
<?php endforeach; ?>

<table class="admin-table">
    <thead><tr><th>Code</th><th>Type</th><th>Valeur</th><th>Statut</th><th></th></tr></thead>
    <tbody>
        <?php foreach ($promos as $p): ?>
        <tr>
            <td><code><?= htmlspecialchars($p['code']) ?></code></td>
            <td><?= $p['type'] === 'percent' ? 'Pourcentage' : 'Montant fixe' ?></td>
            <td><?= $p['type'] === 'percent' ? (int) $p['value'] . ' %' : number_format((float) $p['value'], 0, ',', ' ') . ' DA' ?></td>
            <td>
                <?php if ($p['is_active']): ?>
                    <span class="badge badge-on">Actif</span>
                <?php else: ?>
                    <span class="badge badge-off">Désactivé</span>
                <?php endif; ?>
            </td>
            <td class="admin-table-actions">
                <form method="post">
                    <?= csrf_field() ?>
                    <input type="hidden" name="action" value="toggle">
                    <input type="hidden" name="code" value="<?= htmlspecialchars($p['code']) ?>">
                    <button type="submit" class="link-action"><?= $p['is_active'] ? 'Désactiver' : 'Activer' ?></button>
                </form>
                <form method="post" onsubmit="return confirm('Supprimer ce code ?');">
                    <?= csrf_field() ?>
                    <input type="hidden" name="action" value="delete">
                    <input type="hidden" name="code" value="<?= htmlspecialchars($p['code']) ?>">
                    <button type="submit" class="link-danger">Supprimer</button>
                </form>
            </td>
        </tr>
        <?php endforeach; ?>
        <?php if (!$promos): ?>
        <tr><td colspan="5">Aucun code promo.</td></tr>
        <?php endif; ?>
    </tbody>
</table>

<h2>Ajouter un code</h2>
<form method="post" class="admin-form admin-form-inline">
    <?= csrf_field() ?>
    <input type="hidden" name="action" value="create">

    <label>Code <input type="text" name="code" placeholder="MEDWEAR10" required></label>

    <label>Type
        <select name="type">
            <option value="percent">Pourcentage (%)</option>
            <option value="fixed">Montant fixe (DA)</option>
        </select>
    </label>

    <label>Valeur <input type="number" name="value" min="0" step="0.01" required></label>

    <button type="submit" class="btn-primary">Ajouter</button>
</form>

<?php require __DIR__ . '/includes/footer.php'; ?>
