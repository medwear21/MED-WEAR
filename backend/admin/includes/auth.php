<?php
/**
 * MEED WEAR — admin/includes/auth.php
 * Session bootstrap + login guard, shared by every admin page.
 * require this at the very top of any admin/*.php file (before
 * any HTML output) to enforce login and get CSRF helpers.
 */

declare(strict_types=1);

require __DIR__ . '/../../db.php';

session_set_cookie_params([
    'httponly' => true,
    'samesite' => 'Lax',
    // 'secure' => true, // enable once served over HTTPS
]);
session_start();

function admin_is_logged_in(): bool
{
    return !empty($_SESSION['admin_id']);
}

function admin_require_login(): void
{
    if (!admin_is_logged_in()) {
        header('Location: login.php');
        exit;
    }
}

/** CSRF token helpers — every admin form must include csrf_field(). */
function csrf_token(): string
{
    if (empty($_SESSION['csrf_token'])) {
        $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
    }
    return $_SESSION['csrf_token'];
}

function csrf_field(): string
{
    return '<input type="hidden" name="csrf_token" value="' . htmlspecialchars(csrf_token()) . '">';
}

function csrf_check(): void
{
    $token = $_POST['csrf_token'] ?? '';
    if (!is_string($token) || !hash_equals($_SESSION['csrf_token'] ?? '', $token)) {
        http_response_code(403);
        exit('Invalid CSRF token. Go back and try again.');
    }
}
