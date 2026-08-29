<?php
/**
 * MEED WEAR — api/wilayas.php
 * GET only. Returns the delivery-fee table as JSON shaped like
 * the WILAYAS array in script.js:
 *   [{ id, name_fr, name_ar, delivery_fee }]
 *
 * Front-end swap: replace the hardcoded `let WILAYAS = [...]` in
 * script.js with a fetch to this endpoint during init(), the same
 * way loadProducts() works for the catalogue.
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

$rows = $pdo->query(
    'SELECT id, name_fr, name_ar, delivery_fee FROM wilayas ORDER BY id ASC'
)->fetchAll();

$out = array_map(function (array $row): array {
    return [
        'id'           => (int) $row['id'],
        'name_fr'      => $row['name_fr'],
        'name_ar'      => $row['name_ar'],
        'delivery_fee' => (int) $row['delivery_fee'],
    ];
}, $rows);

echo json_encode($out, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
