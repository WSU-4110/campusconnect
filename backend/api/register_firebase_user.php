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
$email = isset($data['email']) ? trim($data['email']) : null;
$name = $data['name'] ?? null;

if (!$uid || !$email) {
  http_response_code(400);
  echo json_encode(["success" => false, "error" => "Missing UID or email"]);
  exit;
}

if (strtolower(substr($email, -4)) !== '.edu') {
  http_response_code(400);
  echo json_encode(["success" => false, "error" => "A valid .edu email address is required"]);
  exit;
}

$db = (new Database())->getConnection();

// Check if user exists
$stmt = $db->prepare("SELECT id FROM users WHERE id = :id");
$stmt->execute([':id' => $uid]);

if ($stmt->rowCount() === 0) {
  // Insert new Firebase user
  $insert = $db->prepare("INSERT INTO users (id, email, name, password_hash, verified) VALUES (:id, :email, :name, 'FIREBASE_USER', 1)");
  $insert->execute([
    ':id' => $uid,
    ':email' => $email,
    ':name' => $name ?? 'Unknown User'
  ]);
}

echo json_encode(["success" => true]);
?>
