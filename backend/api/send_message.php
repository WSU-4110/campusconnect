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
    echo json_encode(["success" => false, "error" => "Database connection failed"]);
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
    
    // Validate inputs
    $listingId = validateInteger($data['listing_id'] ?? 0, 'Listing ID', 1);
    $receiverId = validateInteger($data['receiver_id'] ?? 0, 'Receiver ID', 1);
    $message = validateString($data['message'] ?? '', 1, 5000, 'Message');
    
    // Verify listing exists and is active
    $listingCheck = $conn->prepare('SELECT id, user_id FROM listings WHERE id = :id AND status = "active" LIMIT 1');
    $listingCheck->bindParam(':id', $listingId, PDO::PARAM_INT);
    $listingCheck->execute();
    $listing = $listingCheck->fetch(PDO::FETCH_ASSOC);
    
    if (!$listing) {
        http_response_code(404);
        echo json_encode(["success" => false, "error" => "Listing not found or not active"]);
        exit;
    }
    
    // Verify receiver exists and is not the current user
    if ($receiverId == $user['id']) {
        http_response_code(400);
        echo json_encode(["success" => false, "error" => "Cannot send message to yourself"]);
        exit;
    }
    
    // Verify the receiver is either the listing owner or a previous participant in this conversation
    $checkReceiver = $conn->prepare('SELECT id FROM users WHERE id = :id LIMIT 1');
    $checkReceiver->bindParam(':id', $receiverId, PDO::PARAM_INT);
    $checkReceiver->execute();
    $receiver = $checkReceiver->fetch(PDO::FETCH_ASSOC);
    
    if (!$receiver) {
        http_response_code(404);
        echo json_encode(["success" => false, "error" => "Receiver not found"]);
        exit;
    }
    
    // Verify that either:
    // 1. Receiver is the listing owner, OR
    // 2. There are existing messages between sender and receiver about this listing
    $isListingOwner = ((int) $listing['user_id']) === $receiverId;
    
    if (!$isListingOwner) {
        $existingMsg = $conn->prepare(
            'SELECT id FROM messages 
             WHERE listing_id = :listing_id 
             AND ((sender_id = :user_id AND receiver_id = :receiver_id) 
                  OR (sender_id = :receiver_id AND receiver_id = :user_id)) 
             LIMIT 1'
        );
        $existingMsg->bindParam(':listing_id', $listingId, PDO::PARAM_INT);
        $existingMsg->bindParam(':user_id', $user['id'], PDO::PARAM_INT);
        $existingMsg->bindParam(':receiver_id', $receiverId, PDO::PARAM_INT);
        $existingMsg->execute();
        
        if (!$existingMsg->fetch()) {
            http_response_code(403);
            echo json_encode(["success" => false, "error" => "Can only message listing owner directly"]);
            exit;
        }
    }
    
    // Insert the message
    $stmt = $conn->prepare(
        "INSERT INTO messages (listing_id, sender_id, receiver_id, message)
         VALUES (:listing_id, :sender_id, :receiver_id, :message)"
    );
    
    $stmt->bindParam(':listing_id', $listingId, PDO::PARAM_INT);
    $stmt->bindParam(':sender_id', $user['id'], PDO::PARAM_INT);
    $stmt->bindParam(':receiver_id', $receiverId, PDO::PARAM_INT);
    $stmt->bindParam(':message', $message, PDO::PARAM_STR);
    
    if (!$stmt->execute()) {
        throw new PDOException('Failed to send message');
    }
    
    $messageId = (int) $conn->lastInsertId();
    
    // Get receiver name for response
    $receiverStmt = $conn->prepare('SELECT name FROM users WHERE id = :id');
    $receiverStmt->bindParam(':id', $receiverId, PDO::PARAM_INT);
    $receiverStmt->execute();
    $receiverName = $receiverStmt->fetch(PDO::FETCH_ASSOC)['name'] ?? 'Unknown';
    
    echo json_encode([
        "success" => true,
        "message_id" => $messageId,
        "message" => "Message sent successfully",
        "receiver" => [
            "id" => $receiverId,
            "name" => $receiverName
        ]
    ]);
    
} catch (PDOException $e) {
    error_log('Send message API error: ' . $e->getMessage());
    http_response_code(500);
    echo json_encode([
        "success" => false,
        "error" => "An error occurred while sending the message"
    ]);
} catch (Exception $e) {
    error_log('Send message API error: ' . $e->getMessage());
    http_response_code(500);
    echo json_encode([
        "success" => false,
        "error" => "An error occurred while sending the message"
    ]);
}
?>

