<?php
/**
 * MEED WEAR — admin/login.php
 */

declare(strict_types=1);

require __DIR__ . '/includes/auth.php';

if (admin_is_logged_in()) {
    header('Location: index.php');
    exit;
}

$error = '';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    csrf_check();

    $username = trim((string) ($_POST['username'] ?? ''));
    $password = (string) ($_POST['password'] ?? '');

    $pdo = meedwear_db();
    $stmt = $pdo->prepare('SELECT id, password_hash FROM admin_users WHERE username = ?');
    $stmt->execute([$username]);
    $user = $stmt->fetch();

    if ($user && password_verify($password, $user['password_hash'])) {
        session_regenerate_id(true);
        $_SESSION['admin_id'] = (int) $user['id'];
        $_SESSION['admin_username'] = $username;
        header('Location: index.php');
        exit;
    }

    $error = 'Identifiants invalides.';
}
?>
<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Connexion — MEED WEAR Admin</title>
    <link rel="stylesheet" href="assets/admin.css">
</head>
<body class="login-page">
    <form class="login-card" method="post" action="login.php">
        <?= csrf_field() ?>
        <h1>MEED WEAR <span>Admin</span></h1>

        <?php if ($error): ?>
            <p class="admin-alert admin-alert-error"><?= htmlspecialchars($error) ?></p>
        <?php endif; ?>

        <label>
            Identifiant
            <input type="text" name="username" required autofocus>
        </label>

        <label>
            Mot de passe
            <input type="password" name="password" required>
        </label>

        <button type="submit" class="btn-primary">Se connecter</button>
    </form>
</body>
</html>
