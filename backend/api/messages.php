<?php
require_once __DIR__ . '/_cors.php';
require_once __DIR__ . '/_bootstrap.php';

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
    // Require authentication - users can only see messages they sent or received
    $user = requireAuthenticatedUser($conn);
    $userId = (int) $user['id'];
    
    // Get optional query parameters for pagination
    $listingId = isset($_GET['listing_id']) ? (int) $_GET['listing_id'] : null;
    $page = isset($_GET['page']) ? max(1, (int) $_GET['page']) : 1;
    $limit = isset($_GET['limit']) ? min(max(1, (int) $_GET['limit']), 100) : 50; // Max 100 per page
    $offset = ($page - 1) * $limit;
    
    // Build query - only messages where user is sender or receiver
    $query = "
        SELECT m.id, m.listing_id, m.sender_id, m.receiver_id, m.message, m.created_at,
               s.name AS sender_name, r.name AS receiver_name, l.title AS listing_title
        FROM messages m
        JOIN users s ON m.sender_id = s.id
        JOIN users r ON m.receiver_id = r.id
        JOIN listings l ON m.listing_id = l.id
        WHERE (m.sender_id = :user_id OR m.receiver_id = :user_id)
    ";
    
    $params = [':user_id' => $userId];
    $paramTypes = [':user_id' => PDO::PARAM_INT];
    
    // Optional: filter by listing
    if ($listingId !== null && $listingId > 0) {
        $query .= " AND m.listing_id = :listing_id";
        $params[':listing_id'] = $listingId;
        $paramTypes[':listing_id'] = PDO::PARAM_INT;
    }
    
    $query .= " ORDER BY m.created_at DESC LIMIT :limit OFFSET :offset";
    
    $stmt = $conn->prepare($query);
    
    foreach ($params as $placeholder => $value) {
        $type = $paramTypes[$placeholder] ?? PDO::PARAM_STR;
        $stmt->bindValue($placeholder, $value, $type);
    }
    
    $stmt->bindValue(':limit', $limit, PDO::PARAM_INT);
    $stmt->bindValue(':offset', $offset, PDO::PARAM_INT);
    
    $stmt->execute();
    $messages = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    // Get total count for pagination info
    $countQuery = "
        SELECT COUNT(*) as total
        FROM messages m
        WHERE (m.sender_id = :user_id OR m.receiver_id = :user_id)
    ";
    
    if ($listingId !== null && $listingId > 0) {
        $countQuery .= " AND m.listing_id = :listing_id";
    }
    
    $countStmt = $conn->prepare($countQuery);
    $countStmt->bindValue(':user_id', $userId, PDO::PARAM_INT);
    if ($listingId !== null && $listingId > 0) {
        $countStmt->bindValue(':listing_id', $listingId, PDO::PARAM_INT);
    }
    $countStmt->execute();
    $totalCount = (int) $countStmt->fetch(PDO::FETCH_ASSOC)['total'];
    
    $response = [
        "success" => true,
        "data" => $messages,
        "count" => count($messages),
        "total" => $totalCount,
        "page" => $page,
        "limit" => $limit,
        "totalPages" => ceil($totalCount / $limit)
    ];

    echo json_encode($response, JSON_PRETTY_PRINT);

} catch (PDOException $e) {
    error_log('Messages API error: ' . $e->getMessage());
    http_response_code(500);
    echo json_encode([
        "success" => false,
        "error" => "An error occurred while processing your request"
    ]);
} catch (Exception $e) {
    error_log('Messages API error: ' . $e->getMessage());
    http_response_code(500);
    echo json_encode([
        "success" => false,
        "error" => "An error occurred while processing your request"
    ]);
}
?>
