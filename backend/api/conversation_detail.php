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
    $user = requireAuthenticatedUser($conn);
    $userId = (int) $user['id'];
    
    // Get conversation parameters
    $listingId = isset($_GET['listing_id']) ? (int) $_GET['listing_id'] : null;
    $otherUserId = isset($_GET['other_user_id']) ? (int) $_GET['other_user_id'] : null;
    
    if (!$listingId || !$otherUserId) {
        http_response_code(400);
        echo json_encode(["success" => false, "error" => "listing_id and other_user_id are required"]);
        exit;
    }
    
    // Pagination
    $page = isset($_GET['page']) ? max(1, (int) $_GET['page']) : 1;
    $limit = isset($_GET['limit']) ? min(max(1, (int) $_GET['limit']), 100) : 50;
    $offset = ($page - 1) * $limit;
    
    // Verify the listing exists and is active
    $checkListing = $conn->prepare('SELECT id, user_id FROM listings WHERE id = :listing_id AND status = "active" LIMIT 1');
    $checkListing->bindParam(':listing_id', $listingId, PDO::PARAM_INT);
    $checkListing->execute();
    $listing = $checkListing->fetch(PDO::FETCH_ASSOC);
    
    if (!$listing) {
        http_response_code(404);
        echo json_encode(["success" => false, "error" => "Listing not found or not active"]);
        exit;
    }
    
    // Verify that either:
    // 1. User is the listing owner OR
    // 2. User is the other participant in an existing conversation OR
    // 3. User is messaging the listing owner for the first time
    $isListingOwner = ((int) $listing['user_id']) === $userId;
    $isConversationParticipant = ((int) $listing['user_id']) === $otherUserId;
    
    if (!$isListingOwner && !$isConversationParticipant && $userId !== $otherUserId) {
        // Check if this is an existing conversation
        $checkConv = $conn->prepare(
            'SELECT id FROM messages 
             WHERE listing_id = :listing_id 
             AND ((sender_id = :user_id AND receiver_id = :other_user_id) 
                  OR (sender_id = :other_user_id AND receiver_id = :user_id)) 
             LIMIT 1'
        );
        $checkConv->bindParam(':listing_id', $listingId, PDO::PARAM_INT);
        $checkConv->bindParam(':user_id', $userId, PDO::PARAM_INT);
        $checkConv->bindParam(':other_user_id', $otherUserId, PDO::PARAM_INT);
        $checkConv->execute();
        
        if (!$checkConv->fetch() && $userId !== $otherUserId) {
            http_response_code(403);
            echo json_encode(["success" => false, "error" => "Can only message listing owner directly"]);
            exit;
        }
    }
    
    // Get all messages in this conversation
    $query = "
        SELECT m.id, m.listing_id, m.sender_id, m.receiver_id, m.message, m.created_at,
               s.name AS sender_name, r.name AS receiver_name,
               l.title AS listing_title
        FROM messages m
        JOIN users s ON m.sender_id = s.id
        JOIN users r ON m.receiver_id = r.id
        JOIN listings l ON m.listing_id = l.id
        WHERE m.listing_id = :listing_id
        AND ((m.sender_id = :user_id AND m.receiver_id = :other_user_id) 
             OR (m.sender_id = :other_user_id AND m.receiver_id = :user_id))
        ORDER BY m.created_at ASC
        LIMIT :limit OFFSET :offset
    ";
    
    $stmt = $conn->prepare($query);
    $stmt->bindParam(':listing_id', $listingId, PDO::PARAM_INT);
    $stmt->bindParam(':user_id', $userId, PDO::PARAM_INT);
    $stmt->bindParam(':other_user_id', $otherUserId, PDO::PARAM_INT);
    $stmt->bindParam(':limit', $limit, PDO::PARAM_INT);
    $stmt->bindParam(':offset', $offset, PDO::PARAM_INT);
    
    $stmt->execute();
    $messages = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    // Get total count
    $countQuery = "
        SELECT COUNT(*) as total
        FROM messages m
        WHERE m.listing_id = :listing_id
        AND ((m.sender_id = :user_id AND m.receiver_id = :other_user_id) 
             OR (m.sender_id = :other_user_id AND m.receiver_id = :user_id))
    ";
    
    $countStmt = $conn->prepare($countQuery);
    $countStmt->bindParam(':listing_id', $listingId, PDO::PARAM_INT);
    $countStmt->bindParam(':user_id', $userId, PDO::PARAM_INT);
    $countStmt->bindParam(':other_user_id', $otherUserId, PDO::PARAM_INT);
    $countStmt->execute();
    $totalCount = (int) $countStmt->fetch(PDO::FETCH_ASSOC)['total'];
    
    // Get listing and other user info
    $listingStmt = $conn->prepare('SELECT id, title FROM listings WHERE id = :id');
    $listingStmt->bindParam(':id', $listingId, PDO::PARAM_INT);
    $listingStmt->execute();
    $listingInfo = $listingStmt->fetch(PDO::FETCH_ASSOC);
    
    $otherUserStmt = $conn->prepare('SELECT id, name FROM users WHERE id = :id');
    $otherUserStmt->bindParam(':id', $otherUserId, PDO::PARAM_INT);
    $otherUserStmt->execute();
    $otherUserInfo = $otherUserStmt->fetch(PDO::FETCH_ASSOC);
    
    // Get listing image
    $imageStmt = $conn->prepare('SELECT image_url FROM listing_images WHERE listing_id = :id ORDER BY id ASC LIMIT 1');
    $imageStmt->bindParam(':id', $listingId, PDO::PARAM_INT);
    $imageStmt->execute();
    $listingImage = $imageStmt->fetch(PDO::FETCH_ASSOC);
    
    echo json_encode([
        "success" => true,
        "data" => [
            "listing" => [
                "id" => (int) $listingInfo['id'],
                "title" => $listingInfo['title'],
                "image_url" => $listingImage['image_url'] ?? null
            ],
            "other_user" => [
                "id" => (int) $otherUserInfo['id'],
                "name" => $otherUserInfo['name']
            ],
            "messages" => $messages
        ],
        "count" => count($messages),
        "total" => $totalCount,
        "page" => $page,
        "limit" => $limit,
        "totalPages" => ceil($totalCount / $limit)
    ], JSON_PRETTY_PRINT);
    
} catch (PDOException $e) {
    error_log('Conversation detail API error: ' . $e->getMessage());
    http_response_code(500);
    echo json_encode([
        "success" => false,
        "error" => "An error occurred while fetching the conversation"
    ]);
} catch (Exception $e) {
    error_log('Conversation detail API error: ' . $e->getMessage());
    http_response_code(500);
    echo json_encode([
        "success" => false,
        "error" => "An error occurred while fetching the conversation"
    ]);
}
?>

