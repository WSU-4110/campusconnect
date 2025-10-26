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

    if ($listingId <= 0) {
        http_response_code(400);
        echo json_encode(["success" => false, "error" => "Missing listing ID"]);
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
        echo json_encode(["success" => false, "error" => "You do not have permission to remove this listing"]);
        exit;
    }

    $imagesStmt = $conn->prepare('SELECT image_url FROM listing_images WHERE listing_id = :id');
    $imagesStmt->bindParam(':id', $listingId, PDO::PARAM_INT);
    $imagesStmt->execute();
    $imageRows = $imagesStmt->fetchAll(PDO::FETCH_ASSOC);
    $imageUrls = array_map(static fn($row) => $row['image_url'], $imageRows);

    $stmt = $conn->prepare(
        "UPDATE listings SET status = 'deleted' WHERE id = :id"
    );

    $stmt->bindParam(':id', $listingId, PDO::PARAM_INT);

    if ($stmt->execute()) {
        if (!empty($imageUrls)) {
            $deleteImages = $conn->prepare('DELETE FROM listing_images WHERE listing_id = :id');
            $deleteImages->bindParam(':id', $listingId, PDO::PARAM_INT);
            $deleteImages->execute();
        }

        echo json_encode([
            "success" => true,
            "message" => "Listing removed successfully",
            "deleted_images" => $imageUrls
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
