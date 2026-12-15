<?php
// Write-only production collector. No admin data, session or shared client key.
require __DIR__ . '/lib.php';

$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
$site = match ($origin) {
    'https://747gp.com', 'https://www.747gp.com' => '747gp.com',
    'https://747heavy.com', 'https://www.747heavy.com' => '747heavy.com',
    default => '',
};
if ($site === '' || $_SERVER['REQUEST_METHOD'] !== 'POST') fail('Invalid source.', 403);
header('Access-Control-Allow-Origin: ' . $origin);
header('Vary: Origin');
rate_limit('production-' . $site, 240, 3600);
$in = json_decode(file_get_contents('php://input', false, null, 0, 1025), true);
$page = $in['page'] ?? null;
$pages = $site === '747gp.com'
    ? ['Title', 'Controls', 'Showroom', 'Tracks', 'Race', 'Proving Straight']
    : ['Home', '747 GP', 'Wave Run', 'Library', 'Log', 'Wave Run game'];
if (!in_array($page, $pages, true)) fail('Unknown page.');
$click = ($in['click'] ?? false) === true;
if ($click && ($site !== '747heavy.com' || !in_array($page, ['747 GP', 'Wave Run'], true))) fail('Invalid game.');
$host = $in['from'] ?? '';
$ref = is_string($host) && filter_var($host, FILTER_VALIDATE_DOMAIN, FILTER_FLAG_HOSTNAME)
    && preg_replace('/^www\./', '', $host) !== $site ? 'https://' . $host : '';
if (!$click) record_event('view', $page, $ref, '', $site);
if ($click || in_array($page, ['Race', 'Proving Straight'], true)) {
    record_event('launch', $page, '', '', $site);
}
maybe_send_report();
respond(['ok' => true]);
