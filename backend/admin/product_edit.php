<?php
/**
 * MEED WEAR — admin/product_edit.php
 * Add (no ?id=) or edit (?id=slug) a product: fields, sizes, price,
 * and photo. Handles its own POST save.
 */

declare(strict_types=1);

require __DIR__ . '/includes/auth.php';
require __DIR__ . '/includes/upload.php';
admin_require_login();

$pdo = meedwear_db();

$isEdit = isset($_GET['id']) && $_GET['id'] !== '';
$product = [
    'id' => '', 'tag' => '', 'price' => '', 'name_fr' => '', 'name_ar' => '',
    'desc_fr' => '', 'desc_ar' => '', 'is_active' => 1, 'sort_order' => 0,
    'image_path' => '',
];
$sizes = [];
$errors = [];

if ($isEdit) {
    $stmt = $pdo->prepare('SELECT * FROM products WHERE id = ?');
    $stmt->execute([$_GET['id']]);
    $row = $stmt->fetch();
    if (!$row) {
        header('Location: index.php');
        exit;
    }
    $product = $row;

    $stmt = $pdo->prepare('SELECT size FROM product_sizes WHERE product_id = ? ORDER BY sort_order');
    $stmt->execute([$_GET['id']]);
    $sizes = array_column($stmt->fetchAll(), 'size');
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    csrf_check();

    $id       = $isEdit ? $product['id'] : trim((string) ($_POST['id'] ?? ''));
    $tag      = trim((string) ($_POST['tag'] ?? ''));
    $price    = (string) ($_POST['price'] ?? '');
    $nameFr   = trim((string) ($_POST['name_fr'] ?? ''));
    $nameAr   = trim((string) ($_POST['name_ar'] ?? ''));
    $descFr   = trim((string) ($_POST['desc_fr'] ?? ''));
    $descAr   = trim((string) ($_POST['desc_ar'] ?? ''));
    $isActive = isset($_POST['is_active']) ? 1 : 0;
    $sortOrder = (int) ($_POST['sort_order'] ?? 0);
    $sizesInput = trim((string) ($_POST['sizes'] ?? ''));
    $sizeList = array_values(array_filter(array_map('trim', explode(',', strtoupper($sizesInput)))));

    if (!$isEdit && !preg_match('/^[a-z0-9\-]{2,40}$/', $id)) {
        $errors[] = 'ID produit invalide (lettres minuscules, chiffres, tirets — ex: "green-v2").';
    }
    if ($nameFr === '') {
        $errors[] = 'Le nom (FR) est obligatoire.';
    }
    if (!is_numeric($price) || (float) $price <= 0) {
        $errors[] = 'Le prix doit être un nombre positif.';
    }
    if (!$sizeList) {
        $errors[] = 'Indiquez au moins une taille (ex: XS, S, M, L, XL).';
    }

    $imagePath = $product['image_path'];
    if (empty($errors)) {
        try {
            $uploaded = handle_image_upload($_FILES['image'] ?? [], 'products');
            if ($uploaded) {
                $imagePath = $uploaded;
            } elseif (!$isEdit && $imagePath === '') {
                $errors[] = 'Une photo est requise pour un nouveau produit.';
            }
        } catch (RuntimeException $e) {
            $errors[] = $e->getMessage();
        }
    }

    if (empty($errors)) {
        try {
            $pdo->beginTransaction();

            if ($isEdit) {
                $stmt = $pdo->prepare(
                    'UPDATE products SET tag=?, price=?, name_fr=?, name_ar=?, desc_fr=?, desc_ar=?,
                        is_active=?, sort_order=?, image_path=? WHERE id=?'
                );
                $stmt->execute([$tag, $price, $nameFr, $nameAr, $descFr, $descAr,
                    $isActive, $sortOrder, $imagePath, $id]);
            } else {
                $exists = $pdo->prepare('SELECT 1 FROM products WHERE id = ?');
                $exists->execute([$id]);
                if ($exists->fetchColumn()) {
                    throw new RuntimeException('Cet ID de produit existe déjà.');
                }
                $stmt = $pdo->prepare(
                    'INSERT INTO products (id, image_path, tag, price, name_fr, name_ar, desc_fr, desc_ar, is_active, sort_order)
                     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
                );
                $stmt->execute([$id, $imagePath, $tag, $price, $nameFr, $nameAr, $descFr, $descAr,
                    $isActive, $sortOrder]);
            }

            $pdo->prepare('DELETE FROM product_sizes WHERE product_id = ?')->execute([$id]);
            $sizeStmt = $pdo->prepare(
                'INSERT INTO product_sizes (product_id, size, sort_order) VALUES (?, ?, ?)'
            );
            foreach (array_values($sizeList) as $i => $size) {
                $sizeStmt->execute([$id, $size, $i]);
            }

            $pdo->commit();
            header('Location: index.php?saved=1');
            exit;
        } catch (Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            $errors[] = $e->getMessage();
        }
    }

    // Re-populate the form with submitted values on error.
    $product = array_merge($product, [
        'id' => $id, 'tag' => $tag, 'price' => $price, 'name_fr' => $nameFr,
        'name_ar' => $nameAr, 'desc_fr' => $descFr, 'desc_ar' => $descAr,
        'is_active' => $isActive, 'sort_order' => $sortOrder, 'image_path' => $imagePath,
    ]);
    $sizes = $sizeList;
}

$pageTitle = $isEdit ? 'Modifier le produit' : 'Nouveau produit';
$activeNav = 'products';
require __DIR__ . '/includes/header.php';
?>

<div class="admin-toolbar">
    <h1><?= $isEdit ? 'Modifier « ' . htmlspecialchars($product['name_fr']) . ' »' : 'Nouveau produit' ?></h1>
    <a href="index.php">&larr; Retour</a>
</div>

<?php foreach ($errors as $err): ?>
    <p class="admin-alert admin-alert-error"><?= htmlspecialchars($err) ?></p>
<?php endforeach; ?>

<form method="post" enctype="multipart/form-data" class="admin-form">
    <?= csrf_field() ?>

    <div class="admin-form-grid">
        <label>
            ID produit <small>(slug, unique — ex: "green"). Ne peut plus changer après création.</small>
            <input type="text" name="id" value="<?= htmlspecialchars($product['id']) ?>"
                   <?= $isEdit ? 'readonly' : 'required pattern="[a-z0-9\-]{2,40}"' ?>>
        </label>

        <label>
            Étiquette CSS <small>(ex: "tag-green" — classe utilisée sur la pastille produit)</small>
            <input type="text" name="tag" value="<?= htmlspecialchars($product['tag']) ?>">
        </label>

        <label>
            Prix (DA)
            <input type="number" name="price" step="0.01" min="0"
                   value="<?= htmlspecialchars((string) $product['price']) ?>" required>
        </label>

        <label>
            Tailles <small>(séparées par des virgules — ex: XS, S, M, L, XL)</small>
            <input type="text" name="sizes" value="<?= htmlspecialchars(implode(', ', $sizes)) ?>" required>
        </label>

        <label>
            Nom (FR)
            <input type="text" name="name_fr" value="<?= htmlspecialchars($product['name_fr']) ?>" required>
        </label>

        <label>
            Nom (AR)
            <input type="text" name="name_ar" value="<?= htmlspecialchars($product['name_ar']) ?>" dir="rtl">
        </label>

        <label class="admin-form-span2">
            Description (FR)
            <textarea name="desc_fr" rows="3"><?= htmlspecialchars($product['desc_fr']) ?></textarea>
        </label>

        <label class="admin-form-span2">
            Description (AR)
            <textarea name="desc_ar" rows="3" dir="rtl"><?= htmlspecialchars($product['desc_ar']) ?></textarea>
        </label>

        <label>
            Ordre d'affichage
            <input type="number" name="sort_order" value="<?= (int) $product['sort_order'] ?>">
        </label>

        <label class="admin-form-checkbox">
            <input type="checkbox" name="is_active" <?= $product['is_active'] ? 'checked' : '' ?>>
            Visible sur le site
        </label>

        <label class="admin-form-span2">
            Photo <small>JPG/PNG/WebP, 5 Mo max. L'image sera recadrée automatiquement
            (object-fit: cover) — inutile de la pré-recadrer aux mêmes dimensions que les autres.</small>
            <input type="file" name="image" accept="image/jpeg,image/png,image/webp"
                   <?= $isEdit ? '' : 'required' ?>>
            <?php if ($product['image_path']): ?>
                <img class="admin-thumb admin-thumb-lg" src="../<?= htmlspecialchars($product['image_path']) ?>" alt="">
            <?php endif; ?>
        </label>
    </div>

    <button type="submit" class="btn-primary">Enregistrer</button>
</form>

<?php require __DIR__ . '/includes/footer.php'; ?>
