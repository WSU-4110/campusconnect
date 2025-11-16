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

require_once __DIR__ . '/../config/database.php';

$dbClass = new Database();
$conn = $dbClass->getConnection();

if (!$conn) {
    http_response_code(500);
    echo json_encode(["success" => false, "error" => "DB connection failed"]);
    exit;
}

try {
    // Handle POST - Create a new message
    if ($_SERVER['REQUEST_METHOD'] === 'POST') {
        $data = json_decode(file_get_contents("php://input"), true);
        
        $listing_id = $data['listing_id'] ?? null;
        $sender_id = $data['sender_id'] ?? null;
        $receiver_id = $data['receiver_id'] ?? null;
        $message = $data['message'] ?? null;
        
        if (!$listing_id || !$sender_id || !$receiver_id || !$message) {
            http_response_code(400);
            echo json_encode([
                "success" => false,
                "error" => "Missing required fields: listing_id, sender_id, receiver_id, message"
            ]);
            exit;
        }
        
        // Validate that the listing exists
        $stmt = $conn->prepare("SELECT id, user_id FROM listings WHERE id = :listing_id AND status = 'active'");
        $stmt->bindParam(':listing_id', $listing_id, PDO::PARAM_INT);
        $stmt->execute();
        $listing = $stmt->fetch(PDO::FETCH_ASSOC);
        
        if (!$listing) {
            http_response_code(404);
            echo json_encode([
                "success" => false,
                "error" => "Listing not found or inactive"
            ]);
            exit;
        }
        
        // Insert the message
        $stmt = $conn->prepare("
            INSERT INTO messages (listing_id, sender_id, receiver_id, message)
            VALUES (:listing_id, :sender_id, :receiver_id, :message)
        ");
        $stmt->bindParam(':listing_id', $listing_id, PDO::PARAM_INT);
        $stmt->bindParam(':sender_id', $sender_id, PDO::PARAM_STR);
        $stmt->bindParam(':receiver_id', $receiver_id, PDO::PARAM_STR);
        $stmt->bindParam(':message', $message, PDO::PARAM_STR);
        $stmt->execute();
        
        $message_id = $conn->lastInsertId();
        
        // Fetch the created message with user names
        $stmt = $conn->prepare("
            SELECT m.id, m.listing_id, m.sender_id, m.receiver_id, m.message, m.created_at,
                   s.name AS sender_name, r.name AS receiver_name, l.title AS listing_title
            FROM messages m
            JOIN users s ON m.sender_id = s.id
            JOIN users r ON m.receiver_id = r.id
            JOIN listings l ON m.listing_id = l.id
            WHERE m.id = :message_id
        ");
        $stmt->bindParam(':message_id', $message_id, PDO::PARAM_INT);
        $stmt->execute();
        $newMessage = $stmt->fetch(PDO::FETCH_ASSOC);
        
        echo json_encode([
            "success" => true,
            "data" => $newMessage
        ], JSON_PRETTY_PRINT);
        
    } else {
        // Handle GET - Retrieve messages
        
        // PRIORITY 1: Get messages for a specific conversation (most specific - 3 parameters)
        if (isset($_GET['listing_id']) && isset($_GET['user_id']) && isset($_GET['other_user_id'])) {
            $listing_id = $_GET['listing_id'];
            $user_id = $_GET['user_id'];
            $other_user_id = $_GET['other_user_id'];
            
            $stmt = $conn->prepare("
                SELECT m.id, m.listing_id, m.sender_id, m.receiver_id, m.message, m.created_at,
                       s.name AS sender_name, r.name AS receiver_name, l.title AS listing_title
                FROM messages m
                JOIN users s ON m.sender_id = s.id
                JOIN users r ON m.receiver_id = r.id
                JOIN listings l ON m.listing_id = l.id
                WHERE m.listing_id = :listing_id
                  AND ((m.sender_id = :user_id1 AND m.receiver_id = :other_user_id1)
                   OR (m.sender_id = :other_user_id2 AND m.receiver_id = :user_id2))
                ORDER BY m.created_at ASC
            ");
            $stmt->bindParam(':listing_id', $listing_id, PDO::PARAM_INT);
            $stmt->bindParam(':user_id1', $user_id, PDO::PARAM_STR);
            $stmt->bindParam(':user_id2', $user_id, PDO::PARAM_STR);
            $stmt->bindParam(':other_user_id1', $other_user_id, PDO::PARAM_STR);
            $stmt->bindParam(':other_user_id2', $other_user_id, PDO::PARAM_STR);
            $stmt->execute();
            $messages = $stmt->fetchAll(PDO::FETCH_ASSOC);
            
            echo json_encode([
                "success" => true,
                "data" => $messages,
                "count" => count($messages)
            ], JSON_PRETTY_PRINT);
            
        } 
        // PRIORITY 2: Get conversations for a specific user (less specific - 1 parameter)
        else if (isset($_GET['user_id'])) {
            $user_id = $_GET['user_id'];
            
            // Get all messages for this user
            $stmt = $conn->prepare("
                SELECT 
                    m.listing_id,
                    m.sender_id,
                    m.receiver_id,
                    m.created_at,
                    m.message,
                    l.title AS listing_title,
                    s.name AS sender_name,
                    r.name AS receiver_name
                FROM messages m
                JOIN listings l ON m.listing_id = l.id
                JOIN users s ON m.sender_id = s.id
                JOIN users r ON m.receiver_id = r.id
                WHERE m.sender_id = :user_id1 OR m.receiver_id = :user_id2
                ORDER BY m.created_at DESC
            ");
            $stmt->bindParam(':user_id1', $user_id, PDO::PARAM_STR);
            $stmt->bindParam(':user_id2', $user_id, PDO::PARAM_STR);
            $stmt->execute();
            $allMessages = $stmt->fetchAll(PDO::FETCH_ASSOC);
            
            // Process messages to create unique conversations
            $conversationsMap = [];
            
            foreach ($allMessages as $msg) {
                // Determine the other user
                $other_user_id = ($msg['sender_id'] === $user_id) ? $msg['receiver_id'] : $msg['sender_id'];
                $other_user_name = ($msg['sender_id'] === $user_id) ? $msg['receiver_name'] : $msg['sender_name'];
                
                // Create unique key for this conversation
                $conv_key = $msg['listing_id'] . '_' . $other_user_id;
                
                // If this conversation doesn't exist yet, or this message is newer
                if (!isset($conversationsMap[$conv_key])) {
                    $conversationsMap[$conv_key] = [
                        'listing_id' => $msg['listing_id'],
                        'listing_title' => $msg['listing_title'],
                        'other_user_id' => $other_user_id,
                        'other_user_name' => $other_user_name,
                        'last_message' => $msg['message'],
                        'last_message_time' => $msg['created_at']
                    ];
                }
            }
            
            // Convert to array and sort by last message time
            $conversations = array_values($conversationsMap);
            usort($conversations, function($a, $b) {
                return strtotime($b['last_message_time']) - strtotime($a['last_message_time']);
            });
            
            echo json_encode([
                "success" => true,
                "data" => $conversations,
                "count" => count($conversations)
            ], JSON_PRETTY_PRINT);
            
        } 
        // PRIORITY 3: Get all messages (fallback - for admin/debugging)
        else {
            $stmt = $conn->prepare("
                SELECT m.id, m.listing_id, m.sender_id, m.receiver_id, m.message, m.created_at,
                       s.name AS sender_name, r.name AS receiver_name, l.title AS listing_title
                FROM messages m
                JOIN users s ON m.sender_id = s.id
                JOIN users r ON m.receiver_id = r.id
                JOIN listings l ON m.listing_id = l.id
                ORDER BY m.created_at DESC
            ");
            $stmt->execute();
            $messages = $stmt->fetchAll(PDO::FETCH_ASSOC);

            echo json_encode([
                "success" => true,
                "data" => $messages,
                "count" => count($messages)
            ], JSON_PRETTY_PRINT);
        }
    }

} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode([
        "success" => false,
        "error" => "Query failed: " . $e->getMessage()
    ]);
}
?>