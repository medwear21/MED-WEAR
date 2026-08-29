<?php
/**
 * MEED WEAR — api/products.php
 * GET only. Returns the active product catalogue as JSON shaped
 * exactly like PRODUCTS_FALLBACK in script.js:
 *   [{ id, img, tag, price, sizes:[...], name:{fr,ar}, desc:{fr,ar} }]
 *
 * Front-end swap: in script.js, replace the body of loadProducts()
 * with:
 *   return fetch('api/products.php').then(function (r) { return r.json(); });
 * No other file needs to change.
 */

declare(strict_types=1);

require __DIR__ . '/../db.php';

header('Content-Type: application/json; charset=utf-8');

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    http_response_code(405);
    echo json_encode(['error' => 'Method not allowed.']);
    exit;
}

$pdo = meedwear_db();

$products = $pdo->query(
    'SELECT id, image_path, tag, price, name_fr, name_ar, desc_fr, desc_ar
     FROM products
     WHERE is_active = 1
     ORDER BY sort_order ASC, id ASC'
)->fetchAll();

$sizesStmt = $pdo->prepare(
    'SELECT size FROM product_sizes WHERE product_id = :id ORDER BY sort_order ASC'
);

$out = [];
foreach ($products as $row) {
    $sizesStmt->execute(['id' => $row['id']]);
    $sizes = array_column($sizesStmt->fetchAll(), 'size');

    $out[] = [
        'id'    => $row['id'],
        'img'   => $row['image_path'],
        'tag'   => $row['tag'],
        'price' => (float) $row['price'],
        'sizes' => $sizes,
        'name'  => ['fr' => $row['name_fr'], 'ar' => $row['name_ar']],
        'desc'  => ['fr' => $row['desc_fr'], 'ar' => $row['desc_ar']],
    ];
}

echo json_encode($out, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
