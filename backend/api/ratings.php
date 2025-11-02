<?php
require_once __DIR__ . '/_cors.php';
require_once __DIR__ . '/_bootstrap.php';
require_once __DIR__ . '/_validation.php';

handleCorsPreflight();
setCorsHeaders();

$dbClass = new Database();
$conn = $dbClass->getConnection();

if (!$conn) {
    http_response_code(500);
    echo json_encode(["success" => false, "error" => "Database connection failed"]);
    exit;
}

try {
    if ($_SERVER['REQUEST_METHOD'] === 'POST') {
        // CREATE RATING
        $user = requireAuthenticatedUser($conn);
        
        $data = json_decode(file_get_contents("php://input"), true);
        
        if (!is_array($data)) {
            http_response_code(400);
            echo json_encode(["success" => false, "error" => "Invalid request data"]);
            exit;
        }
        
        // Validate inputs
        $listingId = validateInteger($data['listing_id'] ?? 0, 'Listing ID', 1);
        $rateeId = validateInteger($data['ratee_id'] ?? 0, 'Ratee ID', 1);
        $rating = validateInteger($data['rating'] ?? 0, 'Rating', 1, 5);
        $review = isset($data['review']) && $data['review'] !== '' 
            ? validateString($data['review'], 0, 2000, 'Review') 
            : '';
        
        // Verify listing exists and is active or sold
        $listingCheck = $conn->prepare('SELECT id, user_id, status FROM listings WHERE id = :id AND status != "deleted" LIMIT 1');
        $listingCheck->bindParam(':id', $listingId, PDO::PARAM_INT);
        $listingCheck->execute();
        $listing = $listingCheck->fetch(PDO::FETCH_ASSOC);
        
        if (!$listing) {
            http_response_code(404);
            echo json_encode(["success" => false, "error" => "Listing not found"]);
            exit;
        }
        
        // Verify ratee exists
        $rateeCheck = $conn->prepare('SELECT id, name FROM users WHERE id = :id LIMIT 1');
        $rateeCheck->bindParam(':id', $rateeId, PDO::PARAM_INT);
        $rateeCheck->execute();
        $ratee = $rateeCheck->fetch(PDO::FETCH_ASSOC);
        
        if (!$ratee) {
            http_response_code(404);
            echo json_encode(["success" => false, "error" => "User not found"]);
            exit;
        }
        
        // Prevent self-rating
        if ($rateeId == $user['id']) {
            http_response_code(400);
            echo json_encode(["success" => false, "error" => "Cannot rate yourself"]);
            exit;
        }
        
        // Check if user already rated this listing (unique constraint)
        $existingCheck = $conn->prepare('SELECT id FROM ratings WHERE listing_id = :listing_id AND rater_id = :rater_id LIMIT 1');
        $existingCheck->bindParam(':listing_id', $listingId, PDO::PARAM_INT);
        $existingCheck->bindParam(':rater_id', $user['id'], PDO::PARAM_INT);
        $existingCheck->execute();
        
        if ($existingCheck->fetch()) {
            http_response_code(400);
            echo json_encode(["success" => false, "error" => "You have already rated this listing"]);
            exit;
        }
        
        // Verify ratee is the listing owner
        if (((int) $listing['user_id']) !== $rateeId) {
            http_response_code(400);
            echo json_encode(["success" => false, "error" => "Can only rate the listing owner"]);
            exit;
        }
        
        // Insert rating
        $stmt = $conn->prepare(
            "INSERT INTO ratings (listing_id, rater_id, ratee_id, rating, review)
             VALUES (:listing_id, :rater_id, :ratee_id, :rating, :review)"
        );
        
        $stmt->bindParam(':listing_id', $listingId, PDO::PARAM_INT);
        $stmt->bindParam(':rater_id', $user['id'], PDO::PARAM_INT);
        $stmt->bindParam(':ratee_id', $rateeId, PDO::PARAM_INT);
        $stmt->bindParam(':rating', $rating, PDO::PARAM_INT);
        $stmt->bindParam(':review', $review, PDO::PARAM_STR);
        
        if (!$stmt->execute()) {
            throw new PDOException('Failed to create rating');
        }
        
        $ratingId = (int) $conn->lastInsertId();
        
        echo json_encode([
            "success" => true,
            "message" => "Rating submitted successfully",
            "rating_id" => $ratingId
        ]);
        
    } else {
        // GET RATINGS
        $user = requireAuthenticatedUser($conn);
        
        // Get query parameters
        $userId = isset($_GET['user_id']) ? (int) $_GET['user_id'] : null;
        $listingId = isset($_GET['listing_id']) ? (int) $_GET['listing_id'] : null;
        
        if (!$userId && !$listingId) {
            http_response_code(400);
            echo json_encode(["success" => false, "error" => "user_id or listing_id is required"]);
            exit;
        }
        
        // Pagination
        $page = isset($_GET['page']) ? max(1, (int) $_GET['page']) : 1;
        $limit = isset($_GET['limit']) ? min(max(1, (int) $_GET['limit']), 100) : 50;
        $offset = ($page - 1) * $limit;
        
        // Build query
        $query = "
            SELECT r.id, r.listing_id, r.rater_id, r.ratee_id, r.rating, r.review, r.created_at,
                   l.title AS listing_title,
                   u.name AS rater_name
            FROM ratings r
            JOIN users u ON r.rater_id = u.id
            JOIN listings l ON r.listing_id = l.id
            WHERE 1=1
        ";
        
        $params = [];
        $paramTypes = [];
        
        if ($userId) {
            $query .= " AND r.ratee_id = :user_id";
            $params[':user_id'] = $userId;
            $paramTypes[':user_id'] = PDO::PARAM_INT;
        }
        
        if ($listingId) {
            $query .= " AND r.listing_id = :listing_id";
            $params[':listing_id'] = $listingId;
            $paramTypes[':listing_id'] = PDO::PARAM_INT;
        }
        
        $query .= " ORDER BY r.created_at DESC LIMIT :limit OFFSET :offset";
        
        $stmt = $conn->prepare($query);
        
        foreach ($params as $placeholder => $value) {
            $type = $paramTypes[$placeholder] ?? PDO::PARAM_STR;
            $stmt->bindValue($placeholder, $value, $type);
        }
        
        $stmt->bindValue(':limit', $limit, PDO::PARAM_INT);
        $stmt->bindValue(':offset', $offset, PDO::PARAM_INT);
        
        $stmt->execute();
        $ratings = $stmt->fetchAll(PDO::FETCH_ASSOC);
        
        // Get total count
        $countQuery = "SELECT COUNT(*) as total FROM ratings r WHERE 1=1";
        if ($userId) {
            $countQuery .= " AND r.ratee_id = :user_id";
        }
        if ($listingId) {
            $countQuery .= " AND r.listing_id = :listing_id";
        }
        
        $countStmt = $conn->prepare($countQuery);
        foreach ($params as $placeholder => $value) {
            $type = $paramTypes[$placeholder] ?? PDO::PARAM_STR;
            $countStmt->bindValue($placeholder, $value, $type);
        }
        $countStmt->execute();
        $totalCount = (int) $countStmt->fetch(PDO::FETCH_ASSOC)['total'];
        
        // Calculate average rating
        $avgQuery = "SELECT AVG(rating) as avg_rating FROM ratings r WHERE 1=1";
        if ($userId) {
            $avgQuery .= " AND r.ratee_id = :user_id";
        }
        if ($listingId) {
            $avgQuery .= " AND r.listing_id = :listing_id";
        }
        
        $avgStmt = $conn->prepare($avgQuery);
        foreach ($params as $placeholder => $value) {
            $type = $paramTypes[$placeholder] ?? PDO::PARAM_STR;
            $avgStmt->bindValue($placeholder, $value, $type);
        }
        $avgStmt->execute();
        $avgResult = $avgStmt->fetch(PDO::FETCH_ASSOC);
        $averageRating = $avgResult['avg_rating'] ? round((float) $avgResult['avg_rating'], 1) : null;
        
        echo json_encode([
            "success" => true,
            "data" => $ratings,
            "average_rating" => $averageRating,
            "count" => count($ratings),
            "total" => $totalCount,
            "page" => $page,
            "limit" => $limit,
            "totalPages" => ceil($totalCount / $limit)
        ], JSON_PRETTY_PRINT);
    }
    
} catch (PDOException $e) {
    error_log('Ratings API error: ' . $e->getMessage());
    http_response_code(500);
    echo json_encode([
        "success" => false,
        "error" => "An error occurred while processing your request"
    ]);
} catch (Exception $e) {
    error_log('Ratings API error: ' . $e->getMessage());
    http_response_code(500);
    echo json_encode([
        "success" => false,
        "error" => "An error occurred while processing your request"
    ]);
}
?>

