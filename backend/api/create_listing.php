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
    $categoryId = isset($data['category_id']) ? (int) $data['category_id'] : 0;
    $priceValue = isset($data['price']) && $data['price'] !== '' ? $data['price'] : '0.00';
    $price = number_format((float) $priceValue, 2, '.', '');
    $images = [];

    if (isset($data['images']) && is_array($data['images'])) {
        foreach ($data['images'] as $url) {
            if (is_string($url)) {
                $cleanUrl = trim($url);
                if ($cleanUrl !== '') {
                    $images[] = substr($cleanUrl, 0, 2000);
                }
            }
            if (count($images) >= 10) {
                break;
            }
        }
    }

    // Validate required fields
    if ($title === '' || $description === '' || $campusLocation === '' || $categoryId <= 0) {
        http_response_code(400);
        echo json_encode(["success" => false, "error" => "Missing required fields"]);
        exit;
    }

    $categoryCheck = $conn->prepare('SELECT id FROM categories WHERE id = :id LIMIT 1');
    $categoryCheck->bindParam(':id', $categoryId, PDO::PARAM_INT);
    $categoryCheck->execute();
    if (!$categoryCheck->fetch(PDO::FETCH_ASSOC)) {
        http_response_code(400);
        echo json_encode(["success" => false, "error" => "Invalid category selected"]);
        exit;
    }

    $conn->beginTransaction();

    // Insert new listing
    $stmt = $conn->prepare(
        "INSERT INTO listings (user_id, category_id, title, description, price, campus_location, status)
         VALUES (:user_id, :category_id, :title, :description, :price, :campus_location, 'active')"
    );

    $stmt->bindParam(':user_id', $user['id'], PDO::PARAM_INT);
    $stmt->bindParam(':category_id', $categoryId, PDO::PARAM_INT);
    $stmt->bindParam(':title', $title, PDO::PARAM_STR);
    $stmt->bindParam(':description', $description, PDO::PARAM_STR);
    $stmt->bindParam(':price', $price, PDO::PARAM_STR);
    $stmt->bindParam(':campus_location', $campusLocation, PDO::PARAM_STR);

    if (!$stmt->execute()) {
        throw new PDOException('Failed to create listing');
    }

    $listing_id = (int) $conn->lastInsertId();

    if (!empty($images)) {
        $imageStmt = $conn->prepare(
            "INSERT INTO listing_images (listing_id, image_url) VALUES (:listing_id, :image_url)"
        );

        foreach ($images as $imageUrl) {
            $imageStmt->bindValue(':listing_id', $listing_id, PDO::PARAM_INT);
            $imageStmt->bindValue(':image_url', $imageUrl, PDO::PARAM_STR);
            $imageStmt->execute();
        }
    }

    $conn->commit();

    echo json_encode([
        "success" => true,
        "message" => "Listing created successfully",
        "listing_id" => $listing_id
    ]);

} catch (PDOException $e) {
    if ($conn->inTransaction()) {
        $conn->rollBack();
    }
    http_response_code(500);
    echo json_encode([
        "success" => false,
        "error" => "Database error: " . $e->getMessage()
    ]);
}
?>
