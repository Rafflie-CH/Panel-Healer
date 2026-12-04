<?php
$p = '/var/www/pterodactyl/app/Http/Controllers/Nusantara/DevStudioController.php';
$s = file_get_contents($p);

$bad = '        $user->tokens()->where("name", "like", "dev-studio:%")->delete();';
$good = '        \DB::table("api_keys")->where("user_id", $user->id)->where("memo", "like", "dev-studio:%")->delete();';

if (strpos($s, $bad) !== false) {
    $s = str_replace($bad, $good, $s);
    file_put_contents($p, $s);
    echo "QUERY-FIXED\n";
} elseif (strpos($s, 'api_keys') !== false && strpos($s, 'dev-studio:%') !== false) {
    echo "ALREADY-OK\n";
} else {
    echo "PATTERN-MISSING\n";
    exit(1);
}

foreach (array_filter(explode("\n", $s)) as $line) {
    if (strpos($line, 'dev-studio:%') !== false) {
        echo "LINE: " . trim($line) . "\n";
    }
}
