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
    
    // Get all unique conversations for this user
    // Use a simpler approach with subqueries to avoid GROUP BY issues
    $query = "
        SELECT DISTINCT
            m.listing_id,
            (
                SELECT title FROM listings WHERE id = m.listing_id LIMIT 1
            ) AS listing_title,
            CASE 
                WHEN m.sender_id = :user_id THEN m.receiver_id
                ELSE m.sender_id
            END AS other_user_id
        FROM messages m
        WHERE (m.sender_id = :user_id OR m.receiver_id = :user_id)
    ";
    
    $stmt = $conn->prepare($query);
    $stmt->bindValue(':user_id', $userId, PDO::PARAM_INT);
    $stmt->execute();
    $conversations = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    // Now enrich each conversation with additional data
    $formatted = [];
    foreach ($conversations as $conv) {
        $listingId = $conv['listing_id'];
        $otherUserId = $conv['other_user_id'];
        
        // Get other user's name
        $userStmt = $conn->prepare('SELECT name FROM users WHERE id = :id');
        $userStmt->bindParam(':id', $otherUserId, PDO::PARAM_INT);
        $userStmt->execute();
        $otherUser = $userStmt->fetch(PDO::FETCH_ASSOC);
        
        // Get listing image
        $imageStmt = $conn->prepare('SELECT image_url FROM listing_images WHERE listing_id = :id ORDER BY id ASC LIMIT 1');
        $imageStmt->bindParam(':id', $listingId, PDO::PARAM_INT);
        $imageStmt->execute();
        $listingImage = $imageStmt->fetch(PDO::FETCH_ASSOC);
        
        // Get last message
        $lastMsgStmt = $conn->prepare(
            'SELECT message, created_at 
             FROM messages 
             WHERE ((sender_id = :user_id AND receiver_id = :other_user_id) 
                    OR (sender_id = :other_user_id AND receiver_id = :user_id))
             AND listing_id = :listing_id
             ORDER BY created_at DESC 
             LIMIT 1'
        );
        $lastMsgStmt->bindParam(':user_id', $userId, PDO::PARAM_INT);
        $lastMsgStmt->bindParam(':other_user_id', $otherUserId, PDO::PARAM_INT);
        $lastMsgStmt->bindParam(':listing_id', $listingId, PDO::PARAM_INT);
        $lastMsgStmt->execute();
        $lastMessage = $lastMsgStmt->fetch(PDO::FETCH_ASSOC);
        
        // Get unread count (this is a placeholder since we don't have is_read column yet)
        $unreadCount = 0;
        
        $formatted[] = [
            'conversation_id' => $listingId . '_' . $otherUserId,
            'listing_id' => (int) $listingId,
            'listing_title' => $conv['listing_title'],
            'listing_image' => $listingImage['image_url'] ?? null,
            'other_user' => [
                'id' => (int) $otherUserId,
                'name' => $otherUser['name'] ?? 'Unknown'
            ],
            'last_message' => $lastMessage['message'] ?? '',
            'last_message_time' => $lastMessage['created_at'] ?? null,
            'unread_count' => (int) $unreadCount
        ];
    }
    
    // Sort by last message time descending
    usort($formatted, function($a, $b) {
        if (!$a['last_message_time']) return 1;
        if (!$b['last_message_time']) return -1;
        return strtotime($b['last_message_time']) - strtotime($a['last_message_time']);
    });
    
    echo json_encode([
        "success" => true,
        "data" => $formatted,
        "count" => count($formatted)
    ], JSON_PRETTY_PRINT);
    
} catch (PDOException $e) {
    error_log('Conversations API error: ' . $e->getMessage());
    http_response_code(500);
    echo json_encode([
        "success" => false,
        "error" => "An error occurred while fetching conversations"
    ]);
} catch (Exception $e) {
    error_log('Conversations API error: ' . $e->getMessage());
    http_response_code(500);
    echo json_encode([
        "success" => false,
        "error" => "An error occurred while fetching conversations"
    ]);
}
?>
