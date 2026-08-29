<?php
/**
 * MEED WEAR — api/order.php
 * POST only. Creates an order from the cart.
 *
 * Expected JSON body:
 * {
 *   "nom": "...", "prenom": "...", "telephone": "...",
 *   "wilayaId": 16, "commune": "...", "adresse": "...",
 *   "promoCode": "MEDWEAR10" | null,
 *   "items": [
 *     { "productId": "green", "size": "M", "qty": 1,
 *       "logoType": "default" | "custom", "customText": "" }
 *   ]
 * }
 *
 * SECURITY NOTE: prices, the bundle discount (2+1 free), the promo
 * discount, and the delivery fee are ALL recomputed here from the
 * database — the client's on-screen totals (computeTotals() in
 * script.js) are for display only and are never trusted. This
 * mirrors computeTotals() exactly so the number the customer saw
 * matches what gets stored, but a tampered request can't change
 * what actually gets charged.
 *
 * Front-end swap: in initCheckout() in script.js, after building
 * the order payload, POST it to this endpoint (instead of, or in
 * addition to, the EmailJS call) and use the returned order_ref
 * in the confirmation toast.
 */

declare(strict_types=1);

require __DIR__ . '/../db.php';

header('Content-Type: application/json; charset=utf-8');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['error' => 'Method not allowed.']);
    exit;
}

const PERSONALIZATION_FEE     = 300;
const FREE_DELIVERY_THRESHOLD = 10000;

function bad_request(string $message): void
{
    http_response_code(400);
    echo json_encode(['error' => $message]);
    exit;
}

$body = json_decode(file_get_contents('php://input'), true);
if (!is_array($body)) {
    bad_request('Invalid JSON body.');
}

$nom       = trim((string) ($body['nom'] ?? ''));
$prenom    = trim((string) ($body['prenom'] ?? ''));
$telephone = trim((string) ($body['telephone'] ?? ''));
$wilayaId  = isset($body['wilayaId']) ? (int) $body['wilayaId'] : null;
$commune   = trim((string) ($body['commune'] ?? ''));
$adresse   = trim((string) ($body['adresse'] ?? ''));
$promoCode = isset($body['promoCode']) ? trim((string) $body['promoCode']) : null;
$items     = is_array($body['items'] ?? null) ? $body['items'] : [];

if ($nom === '' || $prenom === '' || $telephone === '' || !$wilayaId || !$items) {
    bad_request('Missing required fields (nom, prenom, telephone, wilayaId, items).');
}

if (!preg_match('/^0[5-7][0-9]{8}$/', preg_replace('/\s+/', '', $telephone))) {
    bad_request('Invalid Algerian phone number.');
}

$pdo = meedwear_db();

try {
    $pdo->beginTransaction();

    // Lock and fetch products referenced by the cart.
    $productIds = array_values(array_unique(array_map(
        fn(array $i) => (string) ($i['productId'] ?? ''),
        $items
    )));
    if (in_array('', $productIds, true)) {
        bad_request('Every cart item needs a productId.');
    }

    $placeholders = implode(',', array_fill(0, count($productIds), '?'));
    $stmt = $pdo->prepare(
        "SELECT id, price FROM products WHERE id IN ($placeholders) AND is_active = 1 FOR UPDATE"
    );
    $stmt->execute($productIds);
    $priceById = [];
    foreach ($stmt->fetchAll() as $row) {
        $priceById[$row['id']] = (float) $row['price'];
    }
    if (count($priceById) !== count($productIds)) {
        bad_request('One or more products are unavailable.');
    }

    // Wilaya delivery fee.
    $stmt = $pdo->prepare('SELECT delivery_fee FROM wilayas WHERE id = ?');
    $stmt->execute([$wilayaId]);
    $wilayaFee = $stmt->fetchColumn();
    if ($wilayaFee === false) {
        bad_request('Unknown wilaya.');
    }
    $wilayaFee = (int) $wilayaFee;

    // Build line items with server-trusted unit prices.
    $lineItems = [];
    $unitPricesFlat = [];
    foreach ($items as $item) {
        $productId = (string) ($item['productId'] ?? '');
        $size      = (string) ($item['size'] ?? '');
        $qty       = max(1, (int) ($item['qty'] ?? 1));
        $logoType  = ($item['logoType'] ?? 'default') === 'custom' ? 'custom' : 'default';
        $customText = $logoType === 'custom'
            ? mb_substr(trim((string) ($item['customText'] ?? '')), 0, 20)
            : null;

        if ($size === '') {
            bad_request('Every cart item needs a size.');
        }
        if ($logoType === 'custom' && $customText === '') {
            bad_request('Custom logo text is required when logoType is "custom".');
        }

        $unitPrice = $priceById[$productId] + ($logoType === 'custom' ? PERSONALIZATION_FEE : 0);

        $lineItems[] = [
            'productId'  => $productId,
            'size'       => $size,
            'qty'        => $qty,
            'unitPrice'  => $unitPrice,
            'logoType'   => $logoType,
            'customText' => $customText,
        ];

        for ($i = 0; $i < $qty; $i++) {
            $unitPricesFlat[] = $unitPrice;
        }
    }

    $subtotal = array_sum(array_map(fn($li) => $li['unitPrice'] * $li['qty'], $lineItems));

    // BUNDLE: every group of 3 units → cheapest unit free (mirrors computeTotals() in script.js).
    sort($unitPricesFlat);
    $freeUnits = intdiv(count($unitPricesFlat), 3);
    $bundleDiscount = array_sum(array_slice($unitPricesFlat, 0, $freeUnits));

    // PROMO
    $promoDiscount = 0;
    if ($promoCode) {
        $stmt = $pdo->prepare(
            'SELECT type, value FROM promo_codes WHERE code = ? AND is_active = 1'
        );
        $stmt->execute([$promoCode]);
        $promo = $stmt->fetch();
        if (!$promo) {
            bad_request('Invalid or inactive promo code.');
        }
        $promoDiscount = $promo['type'] === 'percent'
            ? round(($subtotal - $bundleDiscount) * ((float) $promo['value'] / 100))
            : (float) $promo['value'];
    }

    $afterDiscounts = max(0, $subtotal - $bundleDiscount - $promoDiscount);
    $delivery       = $afterDiscounts >= FREE_DELIVERY_THRESHOLD ? 0 : $wilayaFee;
    $total          = $afterDiscounts + $delivery;

    // Human-facing order reference (e.g. MW-8K3F2A).
    $orderRef = 'MW-' . strtoupper(bin2hex(random_bytes(3)));

    $stmt = $pdo->prepare(
        'INSERT INTO orders
            (order_ref, nom, prenom, telephone, wilaya_id, commune, adresse,
             promo_code, subtotal, delivery_fee, bundle_discount, discount, total)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
    );
    $stmt->execute([
        $orderRef, $nom, $prenom, $telephone, $wilayaId, $commune, $adresse,
        $promoCode ?: null, $subtotal, $delivery, $bundleDiscount, $promoDiscount, $total,
    ]);
    $orderId = (int) $pdo->lastInsertId();

    $itemStmt = $pdo->prepare(
        'INSERT INTO order_items
            (order_id, product_id, size, qty, unit_price, logo_type, custom_text)
         VALUES (?, ?, ?, ?, ?, ?, ?)'
    );
    foreach ($lineItems as $li) {
        $itemStmt->execute([
            $orderId, $li['productId'], $li['size'], $li['qty'],
            $li['unitPrice'], $li['logoType'], $li['customText'],
        ]);
    }

    $pdo->commit();

    echo json_encode([
        'orderRef' => $orderRef,
        'totals'   => [
            'subtotal'       => $subtotal,
            'bundleDiscount' => $bundleDiscount,
            'promoDiscount'  => $promoDiscount,
            'delivery'       => $delivery,
            'total'          => $total,
        ],
    ]);
} catch (Throwable $e) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }
    error_log('MEED WEAR order error: ' . $e->getMessage());
    http_response_code(500);
    echo json_encode(['error' => 'Could not create the order.']);
}
