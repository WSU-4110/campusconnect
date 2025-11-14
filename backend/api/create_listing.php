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

    // Validate required fields
    if (empty($data['user_id']) || empty($data['title'])) {
        http_response_code(400);
        echo json_encode(["success" => false, "error" => "Missing required fields"]);
        exit;
    }

    // If price is empty, set to 0
    if (!isset($data['price']) || $data['price'] === '' || $data['price'] === null) {
        $data['price'] = '0';
    }

    // Handle image - make it optional
    $image_url = null;
    if (!empty($data['images']) && is_array($data['images']) && !empty($data['images'][0])) {
        $image_url = $data['images'][0];
    }

    // Handle category_id - use provided value or default to 1
    $category_id = isset($data['category_id']) && $data['category_id'] !== '' && $data['category_id'] !== null 
        ? intval($data['category_id']) 
        : 1; // Default category_id

    // Ensure description is not null (schema requires NOT NULL)
    $description = $data['description'] ?? '';

    // Insert new listing
    $stmt = $conn->prepare("
        INSERT INTO listings (user_id, title, description, price, campus_location, image_url, category_id, status)
        VALUES (:user_id, :title, :description, :price, :campus_location, :image_url, :category_id, 'active')
    ");

    $stmt->bindParam(':user_id', $data['user_id'], PDO::PARAM_STR); // Firebase UID = string
    $stmt->bindParam(':title', $data['title'], PDO::PARAM_STR);
    $stmt->bindParam(':description', $description, PDO::PARAM_STR);
    $stmt->bindParam(':price', $data['price'], PDO::PARAM_STR);
    $stmt->bindParam(':campus_location', $data['campus_location'], PDO::PARAM_STR);
    $stmt->bindParam(':image_url', $image_url, PDO::PARAM_STR);
    $stmt->bindParam(':category_id', $category_id, PDO::PARAM_INT);

    if ($stmt->execute()) {
        $listing_id = $conn->lastInsertId();
        echo json_encode([
            "success" => true,
            "message" => "Listing created successfully",
            "listing_id" => $listing_id
        ]);
    } else {
        http_response_code(500);
        echo json_encode(["success" => false, "error" => "Failed to create listing"]);
    }

} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode([
        "success" => false,
        "error" => "Database error: " . $e->getMessage()
    ]);
}
?>