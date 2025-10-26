<?php
header("Access-Control-Allow-Origin: http://localhost:3000");
header("Access-Control-Allow-Methods: GET, POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization");
header("Content-Type: application/json; charset=UTF-8");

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
    $data = json_decode(file_get_contents("php://input"), true);

    $listingId = isset($data['id']) ? (int) $data['id'] : 0;
    $title = isset($data['title']) ? trim($data['title']) : '';
    $description = isset($data['description']) ? trim($data['description']) : '';
    $campusLocation = isset($data['campus_location']) ? trim($data['campus_location']) : '';
    $priceValue = isset($data['price']) && $data['price'] !== '' ? $data['price'] : '0.00';
    $price = number_format((float) $priceValue, 2, '.', '');

    if ($listingId <= 0 || $title === '' || $campusLocation === '') {
        http_response_code(400);
        echo json_encode(["success" => false, "error" => "Missing required fields"]);
        exit;
    }

    $user = requireAuthenticatedUser($conn);

    $ownerCheck = $conn->prepare('SELECT user_id FROM listings WHERE id = :id LIMIT 1');
    $ownerCheck->bindParam(':id', $listingId, PDO::PARAM_INT);
    $ownerCheck->execute();
    $existing = $ownerCheck->fetch(PDO::FETCH_ASSOC);

    if (!$existing) {
        http_response_code(404);
        echo json_encode(["success" => false, "error" => "Listing not found"]);
        exit;
    }

    if ((int) $existing['user_id'] !== (int) $user['id']) {
        http_response_code(403);
        echo json_encode(["success" => false, "error" => "You do not have permission to update this listing"]);
        exit;
    }

    $stmt = $conn->prepare(
        "UPDATE listings 
         SET title = :title, description = :description, price = :price, campus_location = :campus_location
         WHERE id = :id"
    );

    $stmt->bindParam(':id', $listingId, PDO::PARAM_INT);
    $stmt->bindParam(':title', $title, PDO::PARAM_STR);
    $stmt->bindParam(':description', $description, PDO::PARAM_STR);
    $stmt->bindParam(':price', $price, PDO::PARAM_STR);
    $stmt->bindParam(':campus_location', $campusLocation, PDO::PARAM_STR);

    if ($stmt->execute()) {
        echo json_encode([
            "success" => true,
            "message" => "Listing updated successfully"
        ]);
    } else {
        http_response_code(500);
        echo json_encode(["success" => false, "error" => "Failed to update listing"]);
    }
    
} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode([
        "success" => false,
        "error" => "Database error: " . $e->getMessage()
    ]);
}
?>
