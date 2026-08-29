<?php
/**
 * MEED WEAR — admin/product_delete.php
 * POST only. Deletes a product row (cascades to sizes/images via FK)
 * and best-effort removes its uploaded file.
 */

declare(strict_types=1);

require __DIR__ . '/includes/auth.php';
require __DIR__ . '/includes/upload.php';
admin_require_login();

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    header('Location: index.php');
    exit;
}

csrf_check();

$id = (string) ($_POST['id'] ?? '');
if ($id === '') {
    header('Location: index.php');
    exit;
}

$pdo = meedwear_db();

$stmt = $pdo->prepare('SELECT image_path FROM products WHERE id = ?');
$stmt->execute([$id]);
$imagePath = $stmt->fetchColumn();

$pdo->prepare('DELETE FROM products WHERE id = ?')->execute([$id]);

if ($imagePath) {
    delete_image_if_owned($imagePath);
}

header('Location: index.php?deleted=1');
exit;
