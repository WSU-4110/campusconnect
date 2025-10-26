<?php
header("Access-Control-Allow-Origin: http://localhost:3000");
header("Access-Control-Allow-Methods: GET, POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization");
header("Content-Type: application/json; charset=UTF-8");

// Handle preflight
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

require_once __DIR__ . '/_bootstrap.php';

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
    $user = requireAuthenticatedUser($conn);

    // Get POST data
    $data = json_decode(file_get_contents("php://input"), true);

    $title = isset($data['title']) ? trim($data['title']) : '';
    $description = isset($data['description']) ? trim($data['description']) : '';
    $campusLocation = isset($data['campus_location']) ? trim($data['campus_location']) : '';
    $priceValue = isset($data['price']) && $data['price'] !== '' ? $data['price'] : '0.00';
    $price = number_format((float) $priceValue, 2, '.', '');

    // Validate required fields
    if ($title === '' || $description === '' || $campusLocation === '') {
        http_response_code(400);
        echo json_encode(["success" => false, "error" => "Missing required fields"]);
        exit;
    }

    // Insert new listing
    $stmt = $conn->prepare(
        "INSERT INTO listings (user_id, title, description, price, campus_location, status)
         VALUES (:user_id, :title, :description, :price, :campus_location, 'active')"
    );

    $stmt->bindParam(':user_id', $user['id'], PDO::PARAM_INT);
    $stmt->bindParam(':title', $title, PDO::PARAM_STR);
    $stmt->bindParam(':description', $description, PDO::PARAM_STR);
    $stmt->bindParam(':price', $price, PDO::PARAM_STR);
    $stmt->bindParam(':campus_location', $campusLocation, PDO::PARAM_STR);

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
