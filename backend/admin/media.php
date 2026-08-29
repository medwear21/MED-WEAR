<?php
/**
 * MEED WEAR — admin/media.php
 * Manage single, non-catalogue images referenced by a
 * data-media-key="..." attribute in index.html (currently just
 * the hero shot, key "hero_product"). Add a new <option> below
 * and a matching data-media-key in the HTML to manage more.
 */

declare(strict_types=1);

require __DIR__ . '/includes/auth.php';
require __DIR__ . '/includes/upload.php';
admin_require_login();

$pdo = meedwear_db();

/** Known media keys and their human labels. Extend as new
 *  data-media-key attributes are added to index.html. */
const MEDIA_KEYS = [
    'hero_product' => "Photo d'accueil (hero)",
];

$errors = [];
$saved = false;

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    csrf_check();

    $key = (string) ($_POST['media_key'] ?? '');
    if (!isset(MEDIA_KEYS[$key])) {
        $errors[] = 'Clé média inconnue.';
    } else {
        try {
            $uploaded = handle_image_upload($_FILES['image'] ?? [], 'media');
            if (!$uploaded) {
                $errors[] = 'Choisissez une image à téléverser.';
            } else {
                $stmt = $pdo->prepare('SELECT image_path FROM site_media WHERE media_key = ?');
                $stmt->execute([$key]);
                $old = $stmt->fetchColumn();

                $pdo->prepare(
                    'INSERT INTO site_media (media_key, image_path) VALUES (?, ?)
                     ON DUPLICATE KEY UPDATE image_path = VALUES(image_path)'
                )->execute([$key, $uploaded]);

                if ($old) {
                    delete_image_if_owned($old);
                }
                $saved = true;
            }
        } catch (RuntimeException $e) {
            $errors[] = $e->getMessage();
        }
    }
}

$rows = $pdo->query('SELECT media_key, image_path FROM site_media')->fetchAll();
$current = array_column($rows, 'image_path', 'media_key');

$pageTitle = 'Médias du site';
$activeNav = 'media';
require __DIR__ . '/includes/header.php';
?>

<div class="admin-toolbar">
    <h1>Médias du site</h1>
</div>

<p class="admin-note">
    Images uniques hors catalogue (ex: la photo d'accueil). Reliées au HTML
    via <code>data-media-key</code> — voir <code>index.html</code>.
</p>

<?php if ($saved): ?>
    <p class="admin-alert admin-alert-success">Image mise à jour.</p>
<?php endif; ?>
<?php foreach ($errors as $err): ?>
    <p class="admin-alert admin-alert-error"><?= htmlspecialchars($err) ?></p>
<?php endforeach; ?>

<div class="admin-media-grid">
    <?php foreach (MEDIA_KEYS as $key => $label): ?>
    <form method="post" enctype="multipart/form-data" class="admin-media-card">
        <?= csrf_field() ?>
        <input type="hidden" name="media_key" value="<?= htmlspecialchars($key) ?>">

        <h3><?= htmlspecialchars($label) ?></h3>
        <code><?= htmlspecialchars($key) ?></code>

        <?php if (!empty($current[$key])): ?>
            <img class="admin-thumb admin-thumb-lg" src="../<?= htmlspecialchars($current[$key]) ?>" alt="">
        <?php else: ?>
            <p class="admin-note">Aucune image définie.</p>
        <?php endif; ?>

        <input type="file" name="image" accept="image/jpeg,image/png,image/webp" required>
        <button type="submit" class="btn-primary">Remplacer</button>
    </form>
    <?php endforeach; ?>
</div>

<?php require __DIR__ . '/includes/footer.php'; ?>
