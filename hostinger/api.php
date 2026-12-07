<?php
declare(strict_types=1);

/**
 * Invoice & Quotation Pro — LiteSpeed PHP 8.3 Zero-Cold-Start Ledger API
 * Exact parity with server.js (/api/health, GET/POST /api/docs, DELETE /api/docs/:id)
 * Developed by Muhammad Ma'mun, S.Sos
 */
header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store, no-cache, must-revalidate');

const INV_DATA_DIR = __DIR__ . '/data';
const INV_STORE_FILE = INV_DATA_DIR . '/documents.json';
const INV_SEED_FILE = __DIR__ . '/seed.json';
const MAX_STORED_DOCS = 100;

function inv_json(int $status, array $payload): never {
    http_response_code($status);
    echo json_encode($payload, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    exit;
}

function inv_atomic_write(string $path, array $data): void {
    if (!is_dir(INV_DATA_DIR)) {
        mkdir(INV_DATA_DIR, 0750, true);
    }
    $tmp = $path . '.' . getmypid() . '.' . bin2hex(random_bytes(4)) . '.tmp';
    file_put_contents($tmp, json_encode($data, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE), LOCK_EX);
    rename($tmp, $path);
}

function inv_read_store(): array {
    if (!is_dir(INV_DATA_DIR)) {
        mkdir(INV_DATA_DIR, 0750, true);
    }
    if (!file_exists(INV_STORE_FILE)) {
        $seedRaw = file_exists(INV_SEED_FILE) ? file_get_contents(INV_SEED_FILE) : '[]';
        $seed = json_decode((string)$seedRaw, true);
        $initial = is_array($seed) ? $seed : [];
        inv_atomic_write(INV_STORE_FILE, $initial);
        return $initial;
    }
    $raw = @file_get_contents(INV_STORE_FILE);
    $parsed = is_string($raw) ? json_decode($raw, true) : null;
    return is_array($parsed) ? array_values($parsed) : [];
}

$route = trim((string)($_GET['route'] ?? ''), '/');
if ($route === '') {
    $uriPath = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';
    $route = trim((string)preg_replace('#^/api/?#', '', $uriPath), '/');
}
$method = strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET');

if ($route === 'health' && $method === 'GET') {
    inv_json(200, [
        'ok' => true,
        'service' => 'invoice-quotation-pro',
        'engine' => 'php-litespeed',
        'version' => '1.1.0',
        'credit' => "Developed by Muhammad Ma'mun, S.Sos"
    ]);
}

if ($route === 'docs' && $method === 'GET') {
    inv_json(200, ['items' => inv_read_store()]);
}

if ($route === 'docs' && $method === 'POST') {
    $rawBody = file_get_contents('php://input');
    if ($rawBody !== false && strlen($rawBody) > 3 * 1024 * 1024) {
        inv_json(413, ['error' => 'Payload exceeds maximum allowed size (3 MB)']);
    }
    $body = $rawBody ? json_decode($rawBody, true) : [];
    if (!is_array($body)) {
        inv_json(400, ['error' => 'Invalid JSON request body']);
    }
    $rawId = (isset($body['id']) && is_string($body['id']) && preg_match('/^[a-zA-Z0-9_-]{3,64}$/', $body['id']))
        ? $body['id']
        : 'doc_' . bin2hex(random_bytes(6));
    $doc = isset($body['doc']) && is_array($body['doc']) ? $body['doc'] : [];

    $items = inv_read_store();
    $record = [
        'id' => $rawId,
        'updatedAt' => gmdate('c'),
        'doc' => $doc
    ];
    $found = false;
    foreach ($items as $idx => $item) {
        if (($item['id'] ?? '') === $rawId) {
            $items[$idx] = $record;
            $found = true;
            break;
        }
    }
    if (!$found) {
        if (count($items) >= MAX_STORED_DOCS) {
            inv_json(400, ['error' => 'Maksimum ' . MAX_STORED_DOCS . ' dokumen tersimpan tercapai.']);
        }
        array_unshift($items, $record);
    }
    inv_atomic_write(INV_STORE_FILE, $items);
    inv_json(200, ['ok' => true, 'record' => $record]);
}

if (str_starts_with($route, 'docs/') && $method === 'DELETE') {
    $targetId = substr($route, 5);
    if (!preg_match('/^[a-zA-Z0-9_-]{3,64}$/', $targetId)) {
        inv_json(400, ['error' => 'Invalid document ID']);
    }
    $items = inv_read_store();
    $filtered = array_values(array_filter($items, fn($item) => ($item['id'] ?? '') !== $targetId));
    if (count($filtered) === count($items)) {
        inv_json(404, ['error' => 'Document not found']);
    }
    inv_atomic_write(INV_STORE_FILE, $filtered);
    inv_json(200, ['ok' => true, 'deletedId' => $targetId]);
}

inv_json(404, ['error' => 'Resource not found']);
