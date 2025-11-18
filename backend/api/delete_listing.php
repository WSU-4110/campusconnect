<?php
header("Access-Control-Allow-Origin: http://localhost:3000");
header("Access-Control-Allow-Methods: GET, POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization");
header("Content-Type: application/json; charset=UTF-8");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

require_once __DIR__ . '/../config/database.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(["success" => false, "error" => "Method not allowed"]);
    exit;
}

$dbClass = new Database();
$conn = $dbClass->getConnection();

if (!$conn) {
    http_response_code(500);
    echo json_encode(["success" => false, "error" => "DB connection failed"]);
    exit;
}

try {
    $data = json_decode(file_get_contents("php://input"), true);
    
    if (empty($data['id'])) {
        http_response_code(400);
        echo json_encode(["success" => false, "error" => "Missing listing ID"]);
        exit;
    }

    $user_id = $data['user_id'] ?? null;
    if (!$user_id) {
        http_response_code(400);
        echo json_encode(["success" => false, "error" => "Missing user ID"]);
        exit;
    }
    
    // Fetch listing owner
    $ownerStmt = $conn->prepare("SELECT user_id FROM listings WHERE id = :id");
    $ownerStmt->bindParam(':id', $data['id'], PDO::PARAM_INT);
    $ownerStmt->execute();
    $owner = $ownerStmt->fetch(PDO::FETCH_ASSOC);

    if (!$owner) {
        http_response_code(404);
        echo json_encode(["success" => false, "error" => "Listing not found"]);
        exit;
    }

    $modStmt = $conn->prepare("SELECT moderator FROM users WHERE id = :uid");
    $modStmt->bindParam(':uid', $user_id, PDO::PARAM_STR);
    $modStmt->execute();
    $modRow = $modStmt->fetch(PDO::FETCH_ASSOC);
    $isMod = isset($modRow['moderator']) ? (int)$modRow['moderator'] : 0;

    if ((string)$owner['user_id'] !== (string)$user_id && $isMod !== 1) {
        http_response_code(403);
        echo json_encode(["success" => false, "error" => "Not authorized to delete this listing"]);
        exit;
    }
    
    $stmt = $conn->prepare(
        "DELETE FROM listings WHERE id = :id"
    );
    
    $stmt->bindParam(':id', $data['id'], PDO::PARAM_INT);
    
    if ($stmt->execute()) {
        echo json_encode([
            "success" => true,
            "message" => "Listing deleted successfully"
        ]);
    } else {
        http_response_code(500);
        echo json_encode(["success" => false, "error" => "Failed to delete listing"]);
    }
    
} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode([
        "success" => false,
        "error" => "Database error: " . $e->getMessage()
    ]);
}
?>