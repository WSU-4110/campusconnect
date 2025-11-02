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
    $data = json_decode(file_get_contents("php://input"), true);
    
    if (!is_array($data)) {
        http_response_code(400);
        echo json_encode(["success" => false, "error" => "Invalid request data"]);
        exit;
    }

    $listingId = isset($data['id']) ? validateInteger($data['id'], 'Listing ID', 1) : 0;
    
    // Validate and sanitize inputs
    $title = isset($data['title']) ? validateString($data['title'], 1, 255, 'Title') : '';
    $description = isset($data['description']) ? validateString($data['description'], 1, 5000, 'Description') : '';
    $campusLocation = isset($data['campus_location']) ? validateString($data['campus_location'], 1, 100, 'Campus location') : '';
    $categoryId = isset($data['category_id']) ? validateInteger($data['category_id'], 'Category', 1) : 0;
    $price = validatePrice($data['price'] ?? '0.00', true);
    $images = null;

    if (array_key_exists('images', $data)) {
        $images = [];
        if (is_array($data['images'])) {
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
    }

    if ($listingId <= 0 || $title === '' || $campusLocation === '' || $categoryId <= 0) {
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

    try {
        $conn->beginTransaction();

        $stmt = $conn->prepare(
            "UPDATE listings 
             SET title = :title, description = :description, price = :price, campus_location = :campus_location,
                 category_id = :category_id
             WHERE id = :id"
        );

        $stmt->bindParam(':id', $listingId, PDO::PARAM_INT);
        $stmt->bindParam(':title', $title, PDO::PARAM_STR);
        $stmt->bindParam(':description', $description, PDO::PARAM_STR);
        $stmt->bindParam(':price', $price, PDO::PARAM_STR);
        $stmt->bindParam(':campus_location', $campusLocation, PDO::PARAM_STR);
        $stmt->bindParam(':category_id', $categoryId, PDO::PARAM_INT);

        if (!$stmt->execute()) {
            throw new PDOException('Failed to update listing');
        }

        if ($images !== null) {
            $deleteStmt = $conn->prepare('DELETE FROM listing_images WHERE listing_id = :listing_id');
            $deleteStmt->bindValue(':listing_id', $listingId, PDO::PARAM_INT);
            $deleteStmt->execute();

            if (!empty($images)) {
                $imageStmt = $conn->prepare(
                    "INSERT INTO listing_images (listing_id, image_url) VALUES (:listing_id, :image_url)"
                );

                foreach ($images as $imageUrl) {
                    $imageStmt->bindValue(':listing_id', $listingId, PDO::PARAM_INT);
                    $imageStmt->bindValue(':image_url', $imageUrl, PDO::PARAM_STR);
                    $imageStmt->execute();
                }
            }
        }

        $conn->commit();

        echo json_encode([
            "success" => true,
            "message" => "Listing updated successfully"
        ]);
    } catch (PDOException $inner) {
        if ($conn->inTransaction()) {
            $conn->rollBack();
        }
        throw $inner;
    }
    
} catch (PDOException $e) {
    error_log('Update listing API error: ' . $e->getMessage());
    http_response_code(500);
    echo json_encode([
        "success" => false,
        "error" => "An error occurred while updating the listing"
    ]);
} catch (Exception $e) {
    error_log('Update listing API error: ' . $e->getMessage());
    http_response_code(500);
    echo json_encode([
        "success" => false,
        "error" => "An error occurred while updating the listing"
    ]);
}
?>
