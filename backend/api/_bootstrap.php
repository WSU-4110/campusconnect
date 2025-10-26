<?php

require_once __DIR__ . '/../config/database.php';

function loadBackendEnv(): void
{
    static $loaded = false;
    if ($loaded) {
        return;
    }

    $envPath = __DIR__ . '/../.env';
    if (file_exists($envPath)) {
        $values = parse_ini_file($envPath, false, INI_SCANNER_RAW);
        if (is_array($values)) {
            foreach ($values as $key => $value) {
                if ($value === false) {
                    $value = '';
                }
                putenv("$key=$value");
                $_ENV[$key] = $value;
            }
        }
    }

    $loaded = true;
}

function env(string $key, $default = null)
{
    loadBackendEnv();
    if (array_key_exists($key, $_ENV)) {
        return $_ENV[$key];
    }

    $value = getenv($key);
    return $value === false ? $default : $value;
}

function getAuthorizationHeader(): ?string
{
    $headers = [];

    if (function_exists('getallheaders')) {
        $headers = getallheaders();
    } else {
        foreach ($_SERVER as $name => $value) {
            if (str_starts_with($name, 'HTTP_')) {
                $headerName = str_replace(' ', '-', ucwords(strtolower(str_replace('_', ' ', substr($name, 5)))));
                $headers[$headerName] = $value;
            }
        }
    }

    foreach ($headers as $key => $value) {
        if (strcasecmp($key, 'Authorization') === 0) {
            return $value;
        }
    }

    return null;
}

function verifyFirebaseIdToken(string $idToken): array
{
    $apiKey = env('FIREBASE_API_KEY');
    if (!$apiKey) {
        http_response_code(500);
        echo json_encode(['success' => false, 'error' => 'Firebase API key is not configured']);
        exit;
    }

    $url = 'https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=' . urlencode($apiKey);
    $payload = json_encode(['idToken' => $idToken]);

    $ch = curl_init($url);
    curl_setopt_array($ch, [
        CURLOPT_POST => true,
        CURLOPT_HTTPHEADER => ['Content-Type: application/json'],
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_POSTFIELDS => $payload,
        CURLOPT_TIMEOUT => 10,
    ]);

    $response = curl_exec($ch);
    $status = curl_getinfo($ch, CURLINFO_HTTP_CODE);

    if ($response === false) {
        $error = curl_error($ch);
        curl_close($ch);
        http_response_code(500);
        echo json_encode(['success' => false, 'error' => 'Auth verification failed: ' . $error]);
        exit;
    }

    curl_close($ch);

    $data = json_decode($response, true);
    if ($status !== 200 || !isset($data['users'][0])) {
        $message = $data['error']['message'] ?? 'Invalid token';
        http_response_code(401);
        echo json_encode(['success' => false, 'error' => $message]);
        exit;
    }

    return $data['users'][0];
}

function getOrCreateUserFromFirebase(PDO $conn, array $firebaseUser): array
{
    $uid = $firebaseUser['localId'];
    $email = $firebaseUser['email'] ?? null;
    $displayName = $firebaseUser['displayName'] ?? null;
    $name = $displayName ?: ($email ? explode('@', $email)[0] : 'CampusConnect User');

    $stmt = $conn->prepare('SELECT id, email, name FROM users WHERE firebase_uid = :uid LIMIT 1');
    $stmt->bindParam(':uid', $uid, PDO::PARAM_STR);
    $stmt->execute();
    $existing = $stmt->fetch(PDO::FETCH_ASSOC);

    if ($existing) {
        return $existing;
    }

    if ($email) {
        $stmt = $conn->prepare('SELECT id, email, name FROM users WHERE email = :email LIMIT 1');
        $stmt->bindParam(':email', $email, PDO::PARAM_STR);
        $stmt->execute();
        $byEmail = $stmt->fetch(PDO::FETCH_ASSOC);

        if ($byEmail) {
            $update = $conn->prepare('UPDATE users SET firebase_uid = :uid WHERE id = :id');
            $update->bindParam(':uid', $uid, PDO::PARAM_STR);
            $update->bindParam(':id', $byEmail['id'], PDO::PARAM_INT);
            $update->execute();

            return $byEmail;
        }
    }

    $insert = $conn->prepare(
        'INSERT INTO users (email, name, password_hash, verified, firebase_uid)
         VALUES (:email, :name, :password_hash, :verified, :firebase_uid)'
    );
    $passwordPlaceholder = 'firebase-auth';
    $verified = isset($firebaseUser['emailVerified']) ? (int) $firebaseUser['emailVerified'] : 0;

    $insert->bindParam(':email', $email);
    $insert->bindParam(':name', $name);
    $insert->bindParam(':password_hash', $passwordPlaceholder);
    $insert->bindParam(':verified', $verified, PDO::PARAM_INT);
    $insert->bindParam(':firebase_uid', $uid);
    $insert->execute();

    $userId = (int) $conn->lastInsertId();

    return [
        'id' => $userId,
        'email' => $email,
        'name' => $name,
    ];
}

function requireAuthenticatedUser(PDO $conn): array
{
    $authHeader = getAuthorizationHeader();
    if (!$authHeader || !preg_match('/Bearer\s+(.*)$/i', $authHeader, $matches)) {
        http_response_code(401);
        echo json_encode(['success' => false, 'error' => 'Authorization token missing']);
        exit;
    }

    $idToken = trim($matches[1]);
    $firebaseUser = verifyFirebaseIdToken($idToken);

    return getOrCreateUserFromFirebase($conn, $firebaseUser);
}

