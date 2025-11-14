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
        
        // Get conversations for a specific user
        if (isset($_GET['user_id'])) {
            $user_id = $_GET['user_id'];
            
            // Get all unique conversations (listing + other user combination)
            $stmt = $conn->prepare("
                SELECT 
                    m.listing_id,
                    l.title AS listing_title,
                    CASE 
                        WHEN m.sender_id = :user_id THEN m.receiver_id
                        ELSE m.sender_id
                    END AS other_user_id,
                    CASE 
                        WHEN m.sender_id = :user_id THEN r.name
                        ELSE s.name
                    END AS other_user_name,
                    MAX(m.created_at) AS last_message_time
                FROM messages m
                JOIN listings l ON m.listing_id = l.id
                JOIN users s ON m.sender_id = s.id
                JOIN users r ON m.receiver_id = r.id
                WHERE m.sender_id = :user_id OR m.receiver_id = :user_id
                GROUP BY m.listing_id, 
                         CASE WHEN m.sender_id = :user_id THEN m.receiver_id ELSE m.sender_id END,
                         l.title,
                         CASE WHEN m.sender_id = :user_id THEN r.name ELSE s.name END
                ORDER BY MAX(m.created_at) DESC
            ");
            $stmt->bindParam(':user_id', $user_id, PDO::PARAM_STR);
            $stmt->execute();
            $conversations = $stmt->fetchAll(PDO::FETCH_ASSOC);
            
            // Get the last message for each conversation
            foreach ($conversations as &$conv) {
                $stmt2 = $conn->prepare("
                    SELECT message 
                    FROM messages 
                    WHERE listing_id = :listing_id
                      AND ((sender_id = :user_id AND receiver_id = :other_user_id)
                       OR (sender_id = :other_user_id AND receiver_id = :user_id))
                    ORDER BY created_at DESC 
                    LIMIT 1
                ");
                $stmt2->bindParam(':listing_id', $conv['listing_id'], PDO::PARAM_INT);
                $stmt2->bindParam(':user_id', $user_id, PDO::PARAM_STR);
                $stmt2->bindParam(':other_user_id', $conv['other_user_id'], PDO::PARAM_STR);
                $stmt2->execute();
                $lastMsg = $stmt2->fetch(PDO::FETCH_ASSOC);
                $conv['last_message'] = $lastMsg ? $lastMsg['message'] : '';
            }
            
            echo json_encode([
                "success" => true,
                "data" => $conversations,
                "count" => count($conversations)
            ], JSON_PRETTY_PRINT);
            
        } 
        // Get messages for a specific conversation (listing + two users)
        else if (isset($_GET['listing_id']) && isset($_GET['user_id']) && isset($_GET['other_user_id'])) {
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
                  AND ((m.sender_id = :user_id AND m.receiver_id = :other_user_id)
                   OR (m.sender_id = :other_user_id AND m.receiver_id = :user_id))
                ORDER BY m.created_at ASC
            ");
            $stmt->bindParam(':listing_id', $listing_id, PDO::PARAM_INT);
            $stmt->bindParam(':user_id', $user_id, PDO::PARAM_STR);
            $stmt->bindParam(':other_user_id', $other_user_id, PDO::PARAM_STR);
            $stmt->execute();
            $messages = $stmt->fetchAll(PDO::FETCH_ASSOC);
            
            echo json_encode([
                "success" => true,
                "data" => $messages,
                "count" => count($messages)
            ], JSON_PRETTY_PRINT);
            
        } 
        // Get all messages (fallback - for admin/debugging)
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
