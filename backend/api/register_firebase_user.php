<?php
header("Access-Control-Allow-Origin: http://localhost:3000");
header("Access-Control-Allow-Methods: POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");
header("Content-Type: application/json; charset=UTF-8");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
  http_response_code(200);
  exit;
}

require_once __DIR__ . '/../config/database.php';

$data = json_decode(file_get_contents("php://input"), true);
$uid = $data['uid'] ?? null;
$email = $data['email'] ?? null;
$name = $data['name'] ?? null;
$moderator = $data['moderator'] ?? 0;

if (!$uid || !$email) {
  http_response_code(400);
  echo json_encode(["success" => false, "error" => "Missing UID or email"]);
  exit;
}

$db = (new Database())->getConnection();

if (!$db) {
  http_response_code(500);
  echo json_encode(["success" => false, "error" => "Database connection failed"]);
  exit;
}

try {
  // Check if user exists
  $stmt = $db->prepare("SELECT id FROM users WHERE id = :id");
  $stmt->execute([':id' => $uid]);

  if ($stmt->rowCount() === 0) {
    // Check if email already exists with different UID
    $emailStmt = $db->prepare("SELECT id FROM users WHERE email = :email");
    $emailStmt->execute([':email' => $email]);
    $existingUser = $emailStmt->fetch(PDO::FETCH_ASSOC);
    
    if ($existingUser) {
      // Email exists but with different UID - this is a conflict
      // For now, just update the existing user's name if needed
      $update = $db->prepare("UPDATE users SET name = :name WHERE email = :email");
      $update->execute([
        ':email' => $email,
        ':name' => $name ?? 'Unknown User'
      ]);
    } else {
      // Insert new Firebase user
      $insert = $db->prepare("INSERT INTO users (id, email, name, password_hash, verified, moderator) VALUES (:id, :email, :name, 'FIREBASE_USER', 1, :moderator)");
      $insert->execute([
        ':id' => $uid,
        ':email' => $email,
        ':name' => $name ?? 'Unknown User',
        ':moderator' => $moderator
      ]);
    }
  } else {
    // User exists - update name if provided
    $update = $db->prepare("UPDATE users SET name = :name WHERE id = :id");
    $update->execute([
      ':id' => $uid,
      ':name' => $name ?? 'Unknown User'
    ]);
  }

  // Fetch the full user record
  $fetch = $db->prepare("SELECT id, email, name, verified, moderator FROM users WHERE id = :id");
  $fetch->execute([':id' => $uid]);
  $user = $fetch->fetch(PDO::FETCH_ASSOC);
  echo json_encode([
    "success" => true,
    "id" => $user['id'],
    "email" => $user['email'],
    "name" => $user['name'],
    "verified" => $user['verified'],
    "moderator" => (int)$user['moderator']
  ]);
} catch (PDOException $e) {
  http_response_code(500);
  echo json_encode([
    "success" => false,
    "error" => "Database error: " . $e->getMessage()
  ]);
}
?>