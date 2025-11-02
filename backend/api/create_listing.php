<?php
require_once __DIR__ . '/_cors.php';
require_once __DIR__ . '/_bootstrap.php';
require_once __DIR__ . '/_validation.php';

handleCorsPreflight();
setCorsHeaders();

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
    
    if (!is_array($data)) {
        http_response_code(400);
        echo json_encode(["success" => false, "error" => "Invalid request data"]);
        exit;
    }

    // Validate and sanitize inputs
    $title = isset($data['title']) && $data['title'] !== '' ? validateString($data['title'], 1, 255, 'Title') : '';
    $description = isset($data['description']) && $data['description'] !== '' ? validateString($data['description'], 1, 5000, 'Description') : '';
    $campusLocation = isset($data['campus_location']) && $data['campus_location'] !== '' ? validateString($data['campus_location'], 1, 100, 'Campus location') : '';
    
    // Validate category_id - must be provided and be a positive integer
    if (!isset($data['category_id']) || $data['category_id'] === '' || $data['category_id'] === null) {
        http_response_code(400);
        echo json_encode(["success" => false, "error" => "Category is required"]);
        exit;
    }
    $categoryId = validateInteger($data['category_id'], 'Category', 1);
    $price = validatePrice($data['price'] ?? '0.00', true);
    
    // Validate images array
    $images = [];
    if (isset($data['images']) && is_array($data['images'])) {
        foreach ($data['images'] as $url) {
            if (is_string($url)) {
                $cleanUrl = trim($url);
                if ($cleanUrl !== '' && filter_var($cleanUrl, FILTER_VALIDATE_URL)) {
                    $images[] = substr($cleanUrl, 0, 2000);
                }
            }
            if (count($images) >= 10) {
                break;
            }
        }
    }

    // Validate required fields are not empty after validation
    if ($title === '' || $description === '' || $campusLocation === '' || $categoryId <= 0) {
        http_response_code(400);
        echo json_encode(["success" => false, "error" => "Missing required fields: " . 
            ($title === '' ? 'Title ' : '') . 
            ($description === '' ? 'Description ' : '') . 
            ($campusLocation === '' ? 'Campus Location ' : '') . 
            ($categoryId <= 0 ? 'Category ' : '')]);
        exit;
    }

    // Verify category exists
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
    $stmt->bindValue(':category_id', $categoryId, PDO::PARAM_INT);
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
    error_log('Create listing PDO error: ' . $e->getMessage());
    error_log('Create listing PDO error trace: ' . $e->getTraceAsString());
    http_response_code(500);
    // Always include detailed error for debugging
    $errorMessage = "An error occurred while creating the listing: " . $e->getMessage();
    echo json_encode([
        "success" => false,
        "error" => $errorMessage
    ]);
} catch (Exception $e) {
    if (isset($conn) && $conn->inTransaction()) {
        $conn->rollBack();
    }
    error_log('Create listing error: ' . $e->getMessage());
    error_log('Create listing error trace: ' . $e->getTraceAsString());
    http_response_code(500);
    // Always include detailed error for debugging
    $errorMessage = "An error occurred while creating the listing: " . $e->getMessage();
    echo json_encode([
        "success" => false,
        "error" => $errorMessage
    ]);
}
?>
