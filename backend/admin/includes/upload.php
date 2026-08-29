<?php
/**
 * MEED WEAR — admin/includes/upload.php
 * Shared image-upload handling for the admin panel (product photos,
 * site media). Validates type/size, writes a random filename to
 * disk, and returns the path to store in the DB (relative to the
 * site root, matching how index.html/script.js reference images
 * today, e.g. "uploads/products/xxxx.jpg").
 */

declare(strict_types=1);

const UPLOAD_MAX_BYTES = 5 * 1024 * 1024; // 5 MB
const UPLOAD_ALLOWED_MIME = [
    'image/jpeg' => 'jpg',
    'image/png'  => 'png',
    'image/webp' => 'webp',
];

/**
 * @param array  $file      A single entry from $_FILES.
 * @param string $subdir    Subfolder under /uploads, e.g. "products".
 * @return string|null      Relative path to store in the DB, or null
 *                           if no file was submitted (not an error —
 *                           callers should keep the existing image).
 * @throws RuntimeException on validation/IO failure.
 */
function handle_image_upload(array $file, string $subdir): ?string
{
    if (($file['error'] ?? UPLOAD_ERR_NO_FILE) === UPLOAD_ERR_NO_FILE) {
        return null;
    }
    if ($file['error'] !== UPLOAD_ERR_OK) {
        throw new RuntimeException('Upload failed (code ' . $file['error'] . ').');
    }
    if ($file['size'] > UPLOAD_MAX_BYTES) {
        throw new RuntimeException('Image too large (max 5 MB).');
    }

    $finfo = finfo_open(FILEINFO_MIME_TYPE);
    $mime  = finfo_file($finfo, $file['tmp_name']);
    finfo_close($finfo);

    if (!isset(UPLOAD_ALLOWED_MIME[$mime])) {
        throw new RuntimeException('Unsupported image type. Use JPG, PNG or WebP.');
    }

    $subdir = trim($subdir, '/');
    $targetDir = __DIR__ . '/../../uploads/' . $subdir;
    if (!is_dir($targetDir) && !mkdir($targetDir, 0755, true) && !is_dir($targetDir)) {
        throw new RuntimeException('Could not create upload directory.');
    }

    $filename = bin2hex(random_bytes(16)) . '.' . UPLOAD_ALLOWED_MIME[$mime];
    $destination = $targetDir . '/' . $filename;

    if (!move_uploaded_file($file['tmp_name'], $destination)) {
        throw new RuntimeException('Could not save the uploaded file.');
    }

    return 'uploads/' . $subdir . '/' . $filename;
}

/** Deletes a previously-stored image path (best-effort, ignores errors). */
function delete_image_if_owned(?string $relativePath): void
{
    if (!$relativePath || !str_starts_with($relativePath, 'uploads/')) {
        return;
    }
    $full = __DIR__ . '/../../' . $relativePath;
    if (is_file($full)) {
        @unlink($full);
    }
}
