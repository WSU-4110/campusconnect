<?php
require_once __DIR__ . '/_cors.php';
require_once __DIR__ . '/_bootstrap.php';

handleCorsPreflight();
setCorsHeaders();

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    http_response_code(405);
    echo json_encode(["success" => false, "error" => "Method not allowed"]);
    exit;
}

$dbClass = new Database();
$conn = $dbClass->getConnection();

if (!$conn) {
    http_response_code(500);
    echo json_encode(["success" => false, "error" => "Database connection failed"]);
    exit;
}

try {
    // Get user ID from query parameter
    $profileUserId = isset($_GET['user_id']) ? (int) $_GET['user_id'] : null;
    
    if (!$profileUserId || $profileUserId < 1) {
        http_response_code(400);
        echo json_encode(["success" => false, "error" => "Valid user_id is required"]);
        exit;
    }
    
    // Get basic user info (no auth required for viewing profiles)
    $stmt = $conn->prepare("SELECT id, name, email, verified, created_at FROM users WHERE id = :id LIMIT 1");
    $stmt->bindParam(':id', $profileUserId, PDO::PARAM_INT);
    $stmt->execute();
    $userData = $stmt->fetch(PDO::FETCH_ASSOC);
    
    if (!$userData) {
        http_response_code(404);
        echo json_encode(["success" => false, "error" => "User not found"]);
        exit;
    }
    
    // Get user statistics
    // Total listings count
    $listingsStmt = $conn->prepare("SELECT COUNT(*) as count FROM listings WHERE user_id = :id AND status != 'deleted'");
    $listingsStmt->bindParam(':id', $profileUserId, PDO::PARAM_INT);
    $listingsStmt->execute();
    $listingsCount = $listingsStmt->fetch(PDO::FETCH_ASSOC)['count'];
    
    // Active listings count
    $activeStmt = $conn->prepare("SELECT COUNT(*) as count FROM listings WHERE user_id = :id AND status = 'active'");
    $activeStmt->bindParam(':id', $profileUserId, PDO::PARAM_INT);
    $activeStmt->execute();
    $activeCount = $activeStmt->fetch(PDO::FETCH_ASSOC)['count'];
    
    // Get average rating (from ratings table)
    $ratingsStmt = $conn->prepare("
        SELECT AVG(rating) as avg_rating, COUNT(*) as rating_count 
        FROM ratings 
        WHERE ratee_id = :id
    ");
    $ratingsStmt->bindParam(':id', $profileUserId, PDO::PARAM_INT);
    $ratingsStmt->execute();
    $ratings = $ratingsStmt->fetch(PDO::FETCH_ASSOC);
    
    // Get member since date
    $memberSince = date('M Y', strtotime($userData['created_at']));
    
    $response = [
        "success" => true,
        "data" => [
            "id" => (int) $userData['id'],
            "name" => $userData['name'],
            "email" => $userData['email'], // Could hide this based on privacy settings
            "verified" => (bool) $userData['verified'],
            "member_since" => $memberSince,
            "created_at" => $userData['created_at'],
            "stats" => [
                "total_listings" => (int) $listingsCount,
                "active_listings" => (int) $activeCount,
                "average_rating" => $ratings['avg_rating'] ? round((float) $ratings['avg_rating'], 1) : null,
                "total_ratings" => (int) $ratings['rating_count']
            ]
        ]
    ];
    
    echo json_encode($response, JSON_PRETTY_PRINT);
    
} catch (PDOException $e) {
    error_log('User profile API error: ' . $e->getMessage());
    http_response_code(500);
    echo json_encode([
        "success" => false,
        "error" => "An error occurred while fetching profile"
    ]);
} catch (Exception $e) {
    error_log('User profile API error: ' . $e->getMessage());
    http_response_code(500);
    echo json_encode([
        "success" => false,
        "error" => "An error occurred while fetching profile"
    ]);
}
?>

