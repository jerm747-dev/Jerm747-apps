<?php
// GET: lists every folder in /projects that has an index.html.
// Add a project by uploading a folder there. An optional project.json in the folder sets
// its title, description and so on (see projects/README.txt).
require __DIR__ . '/lib.php';

rate_limit('games', 120, 900);
$root = dirname(__DIR__) . '/projects';
$kinds = ['game', 'app', 'site', 'tool', 'music', 'experiment'];
$statuses = ['prototype', 'in_progress', 'playable', 'stable', 'client'];
$out = [];

foreach (glob($root . '/*', GLOB_ONLYDIR) ?: [] as $dir) {
    $slug = basename($dir);
    if (!preg_match('/^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/', $slug) || !is_file("$dir/index.html")) continue;
    $m = is_file("$dir/project.json") ? (json_decode((string)file_get_contents("$dir/project.json"), true) ?: []) : [];
    if (!empty($m['hidden'])) continue;

    $cover = '';
    foreach (['cover.webp', 'cover.png', 'cover.jpg', 'cover.jpeg', 'cover.gif'] as $c) {
        if (is_file("$dir/$c")) { $cover = "projects/$slug/$c?v=" . filemtime("$dir/$c"); break; }
    }
    $html = (string)file_get_contents("$dir/index.html", false, null, 0, 4096);
    $title = $m['title'] ?? (preg_match('/<title>([^<]{1,80})<\/title>/i', $html, $t) ? html_entity_decode(trim($t[1])) : ucwords(str_replace(['-', '_'], ' ', $slug)));
    $updated = max(filemtime("$dir/index.html"), is_file("$dir/project.json") ? filemtime("$dir/project.json") : 0);

    $bridge = [];
    $labels = [];
    $btns = ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'SELECT', 'START', 'UP', 'DOWN', 'LEFT', 'RIGHT'];
    foreach ((array)($m['gamepad'] ?? []) as $btn => $key) {
        if (in_array($btn, $btns, true) && is_string($key) && $key !== '' && mb_strlen($key) <= 20) {
            $bridge[$btn] = $key;
            $labels[$btn] = clean((string)(($m['gamepadLabels'] ?? [])[$btn] ?? ''), 30);
        }
    }

    // Optional download link shown on the game's page, e.g. {"label": "Android APK", "url": "/download/gs-fighter-3/"}
    $download = null;
    $dl = $m['download'] ?? null;
    if (is_array($dl) && is_string($dl['url'] ?? null) && preg_match('#^(/[A-Za-z0-9._~/-]*|https://[^\s"<>]{1,300})$#', $dl['url'])) {
        $download = ['url' => $dl['url'], 'label' => clean((string)($dl['label'] ?? 'Download'), 40) ?: 'Download'];
    }

    // Optional screenshots: [{"src": "screenshots/01.webp", "thumb": "screenshots/01-thumb.webp", "caption": "..."}]
    $shots = [];
    foreach (array_slice((array)($m['screenshots'] ?? []), 0, 12) as $sh) {
        $src = is_array($sh) ? (string)($sh['src'] ?? '') : (string)$sh;
        $thumb = is_array($sh) ? (string)($sh['thumb'] ?? '') : '';
        $ok = fn($f) => preg_match('#^[A-Za-z0-9][A-Za-z0-9._/-]{0,120}\.(webp|png|jpe?g|gif)$#i', $f) && !str_contains($f, '..') && is_file("$dir/$f");
        if (!$ok($src)) continue;
        $shots[] = ['src' => "projects/$slug/$src", 'thumb' => $ok($thumb) ? "projects/$slug/$thumb" : "projects/$slug/$src",
                    'caption' => clean((string)(is_array($sh) ? ($sh['caption'] ?? '') : ''), 120)];
    }

    // Optional packs (DLC-style add-ons shown as a secondary card on the game's page):
    // [{"id": "wicked-splash", "title": "...", "label": "New story pack", "tagline": "...", "cover": "story/art/x.webp", "status": "coming_soon"|"playable"}]
    // A playable pack opens index.html?pack=<id>.
    $packs = [];
    foreach (array_slice((array)($m['packs'] ?? []), 0, 4) as $pk) {
        if (!is_array($pk)) continue;
        $id = (string)($pk['id'] ?? '');
        if (!preg_match('/^[a-z0-9-]{1,40}$/', $id)) continue;
        $cv = (string)($pk['cover'] ?? '');
        $cvOk = preg_match('#^[A-Za-z0-9][A-Za-z0-9._/-]{0,120}\.(webp|png|jpe?g)$#i', $cv) && !str_contains($cv, '..') && is_file("$dir/$cv");
        $st = ($pk['status'] ?? '') === 'playable' ? 'playable' : 'coming_soon';
        $packs[] = ['id' => $id, 'title' => clean((string)($pk['title'] ?? $id), 60), 'label' => clean((string)($pk['label'] ?? 'New pack'), 30),
                    'tagline' => clean((string)($pk['tagline'] ?? ''), 200), 'status' => $st,
                    'cover' => $cvOk ? "projects/$slug/$cv?v=" . filemtime("$dir/$cv") : '',
                    'url' => $st === 'playable' ? "projects/$slug/index.html?pack=$id" : ''];
    }

    $out[] = [
        'slug' => $slug,
        'url' => "projects/$slug/index.html",
        'title' => clean((string)$title, 80),
        'tagline' => clean((string)($m['tagline'] ?? ''), 140),
        'description' => clean((string)($m['description'] ?? ''), 1200),
        'kind' => in_array($m['kind'] ?? '', $kinds, true) ? $m['kind'] : 'experiment',
        'status' => in_array($m['status'] ?? '', $statuses, true) ? $m['status'] : 'in_progress',
        'version' => clean((string)($m['version'] ?? ''), 20),
        'controls' => array_values(array_intersect((array)($m['controls'] ?? []), ['gamepad', 'keyboard', 'mouse', 'touch'])),
        'credit' => clean((string)($m['credit'] ?? ''), 240),
        'accent' => preg_match('/^#[0-9a-fA-F]{6}$/', (string)($m['accent'] ?? '')) ? $m['accent'] : '',
        'cover' => $cover,
        'listCover' => is_file("$dir/case.webp") ? "projects/$slug/case.webp?v=" . filemtime("$dir/case.webp") : $cover,
        'order' => (int)($m['order'] ?? 100),
        'isNew' => !empty($m['new']),
        'gamepad' => (object)$bridge,
        'gamepadLabels' => (object)$labels,
        'download' => $download,
        'screenshots' => $shots,
        'packs' => $packs,
        'updated' => gmdate('c', $updated),
    ];
}

usort($out, fn($a, $b) => [$a['order'], $b['updated']] <=> [$b['order'], $a['updated']]);
respond(['ok' => true, 'projects' => $out]);
