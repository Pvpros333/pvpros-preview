<?php
/* PV Pros NY: job application handler for Hostinger.
   Template. build/build.js copies it to /apply.php and fills in TO and DOMAIN.
   Emails each application (with the résumé attached) and keeps nothing on the server
   except a short rate-limit note per visitor. */
declare(strict_types=1);

const TO = 'precisevisionpros@gmail.com';
const DOMAIN = 'precisevisionpros.com';
const MAX_FILE = 8 * 1024 * 1024;
const PER_HOUR = 5;

header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store');
header('X-Robots-Tag: noindex');

$navigate = ($_SERVER['HTTP_SEC_FETCH_MODE'] ?? '') === 'navigate';

function finish(int $code, string $msg, bool $navigate): void {
    http_response_code($code);
    if ($code === 200 && $navigate) { header('Location: /join-our-team/?sent=1', true, 303); exit; }
    if ($navigate) {
        header('Content-Type: text/html; charset=utf-8');
        echo '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>PV Pros NY</title>'
           . '<p style="font:18px system-ui;max-width:560px;margin:15vh auto;padding:0 20px">' . htmlspecialchars($msg)
           . '<br><br><a href="/join-our-team/">Back to the application</a> or call <a href="tel:+18457233317">(845) 723-3317</a>.</p>';
    } else {
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode(['ok' => $code === 200, 'message' => $msg]);
    }
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') { header('Allow: POST'); finish(405, 'Please use the application form.', true); }

// Only this website may post here.
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if ($origin !== '' && parse_url($origin, PHP_URL_HOST) !== ($_SERVER['HTTP_HOST'] ?? '')) finish(403, 'Not allowed.', $navigate);

// Spam trap: real people never see this box. Pretend it worked.
if (trim((string)($_POST['website'] ?? '')) !== '') finish(200, 'Sent.', $navigate);

if (TO === '' || strpos(TO, '%%') !== false) finish(500, 'Applications are not switched on yet.', $navigate);

// A few applications per hour per visitor.
$ip = $_SERVER['REMOTE_ADDR'] ?? 'unknown';
$note = rtrim(sys_get_temp_dir(), '/\\') . '/pvpros-apply-' . hash('sha256', $ip . DOMAIN);
$now = time();
$times = array_filter(array_map('intval', explode(',', (string)@file_get_contents($note))), fn($t) => $t > $now - 3600);
if (count($times) >= PER_HOUR) finish(429, 'Too many applications from this connection. Please try again later or call us.', $navigate);

function field(string $name, int $max): string {
    $v = $_POST[$name] ?? '';
    if (is_array($v)) $v = implode(', ', array_map('strval', $v));
    $v = trim(preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/u', '', (string)$v) ?? '');
    return function_exists('mb_substr') ? mb_substr($v, 0, $max) : substr($v, 0, $max);
}
$one = fn(string $s) => trim(preg_replace('/[\r\n]+/', ' ', $s) ?? '');

$first = $one(field('first-name', 60));
$last = $one(field('last-name', 60));
$phone = $one(field('phone', 25));
$email = $one(field('email', 120));
if ($first === '' || $last === '' || strlen(preg_replace('/\D/', '', $phone)) < 10) finish(400, 'Please fill in your name and a 10-digit phone number.', $navigate);
if ($email !== '' && !filter_var($email, FILTER_VALIDATE_EMAIL)) finish(400, 'That email address doesn’t look right.', $navigate);

$rows = [
    'Name' => "$first $last",
    'Phone' => $phone,
    'Email' => $email ?: '(none)',
    'Town' => $one(field('town', 80)),
    'Interested in' => field('interest', 400),
    'Availability' => $one(field('availability', 40)),
    'Years of experience' => $one(field('experience', 3)),
    "Driver's license" => $one(field('drivers-license', 5)),
    'Earliest start' => $one(field('start-date', 20)),
];
$text = "New job application from the website\n\n";
foreach ($rows as $k => $v) $text .= str_pad($k . ':', 22) . ($v === '' ? '-' : $v) . "\n";
$text .= "\nAbout them:\n" . (field('about', 4000) ?: '-') . "\n";

// Optional résumé
$attach = null;
$f = $_FILES['resume'] ?? null;
if ($f && is_array($f) && ($f['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_NO_FILE) {
    if ($f['error'] !== UPLOAD_ERR_OK || $f['size'] > MAX_FILE) finish(400, 'The résumé must be under 8 MB.', $navigate);
    $ext = strtolower(pathinfo((string)$f['name'], PATHINFO_EXTENSION));
    $ok = ['pdf' => ['application/pdf'], 'doc' => ['application/msword', 'application/octet-stream', 'application/x-ole-storage', 'application/CDFV2'],
           'docx' => ['application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'application/zip', 'application/octet-stream'],
           'jpg' => ['image/jpeg'], 'jpeg' => ['image/jpeg'], 'png' => ['image/png']];
    $mime = function_exists('finfo_open') ? (string)finfo_file(finfo_open(FILEINFO_MIME_TYPE), $f['tmp_name']) : 'application/octet-stream';
    if (!isset($ok[$ext]) || !in_array($mime, $ok[$ext], true) || !is_uploaded_file($f['tmp_name'])) finish(400, 'The résumé must be a PDF, Word file or photo.', $navigate);
    $safe = preg_replace('/[^A-Za-z0-9._-]+/', '-', "$first-$last-resume.$ext");
    $attach = [$safe, $mime, (string)file_get_contents($f['tmp_name'])];
}

$from = 'no-reply@' . DOMAIN;
$subject = '=?UTF-8?B?' . base64_encode("Job application: $first $last") . '?=';
$headers = ["From: PV Pros Website <$from>", 'MIME-Version: 1.0'];
if ($email !== '') $headers[] = "Reply-To: $email";
if ($attach) {
    $b = 'pv' . bin2hex(random_bytes(12));
    $headers[] = "Content-Type: multipart/mixed; boundary=\"$b\"";
    $body = "--$b\r\nContent-Type: text/plain; charset=UTF-8\r\nContent-Transfer-Encoding: base64\r\n\r\n" . chunk_split(base64_encode($text))
          . "--$b\r\nContent-Type: {$attach[1]}; name=\"{$attach[0]}\"\r\nContent-Disposition: attachment; filename=\"{$attach[0]}\"\r\nContent-Transfer-Encoding: base64\r\n\r\n"
          . chunk_split(base64_encode($attach[2])) . "--$b--\r\n";
} else {
    $headers[] = 'Content-Type: text/plain; charset=UTF-8';
    $headers[] = 'Content-Transfer-Encoding: base64';
    $body = chunk_split(base64_encode($text));
}

if (!mail(TO, $subject, $body, implode("\r\n", $headers), '-f' . $from)) finish(500, 'We couldn’t send your application just now. Please try again or call us.', $navigate);

$times[] = $now;
@file_put_contents($note, implode(',', $times), LOCK_EX);
finish(200, 'Sent.', $navigate);
