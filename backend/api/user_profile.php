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
    // Handle POST - Update user profile
    if ($_SERVER['REQUEST_METHOD'] === 'POST') {
        $data = json_decode(file_get_contents("php://input"), true);
        
        $user_id = $data['user_id'] ?? null;
        $name = $data['name'] ?? null;
        $profile_image = $data['profile_image'] ?? null;

        if (!$user_id) {
            http_response_code(400);
            echo json_encode([
                "success" => false,
                "error" => "Missing required field: user_id"
            ]);
            exit;
        }
        
        // Update user name and profile_image
        $stmt = $conn->prepare("
            UPDATE users 
            SET 
                name = COALESCE(:name, name),
                profile_image = COALESCE(:profile_image, profile_image)
            WHERE id = :user_id
        ");
        $stmt->bindParam(':name', $name, PDO::PARAM_STR);
        $stmt->bindParam(':profile_image', $profile_image, PDO::PARAM_STR);
        $stmt->bindParam(':user_id', $user_id, PDO::PARAM_STR);
        $stmt->execute();
        
        // Fetch updated user
        $stmt = $conn->prepare("SELECT id, email, name, profile_image, verified, created_at, moderator FROM users WHERE id = :user_id");
        $stmt->bindParam(':user_id', $user_id, PDO::PARAM_STR);
        $stmt->execute();
        $user = $stmt->fetch(PDO::FETCH_ASSOC);
        
        echo json_encode([
            "success" => true,
            "data" => $user
        ], JSON_PRETTY_PRINT);
        
    } else {
        // Handle GET - Get user profile with stats
        $user_id = $_GET['user_id'] ?? null;
        
        if (!$user_id) {
            http_response_code(400);
            echo json_encode([
                "success" => false,
                "error" => "Missing user_id parameter"
            ]);
            exit;
        }
        
        // Get user basic info
        $stmt = $conn->prepare("SELECT id, email, name, profile_image, verified, created_at, moderator FROM users WHERE id = :user_id");
        $stmt->bindParam(':user_id', $user_id, PDO::PARAM_STR);
        $stmt->execute();
        $user = $stmt->fetch(PDO::FETCH_ASSOC);
        
        // If user doesn't exist, create a basic user record
        if (!$user) {
            // Try to get email from request if provided
            $email = $_GET['email'] ?? 'user@example.com';
            $name = $_GET['name'] ?? 'User';
            
            // Insert new user
            try {
                $insertStmt = $conn->prepare("
                    INSERT INTO users (id, email, name, password_hash, verified) 
                    VALUES (:user_id, :email, :name, 'FIREBASE_USER', 1)
                ");
                $insertStmt->bindParam(':user_id', $user_id, PDO::PARAM_STR);
                $insertStmt->bindParam(':email', $email, PDO::PARAM_STR);
                $insertStmt->bindParam(':name', $name, PDO::PARAM_STR);
                $insertStmt->execute();
                
                // Fetch the newly created user
                $stmt = $conn->prepare("SELECT id, email, name, profile_image, verified, created_at, moderator FROM users WHERE id = :user_id");
                $stmt->bindParam(':user_id', $user_id, PDO::PARAM_STR);
                $stmt->execute();
                $user = $stmt->fetch(PDO::FETCH_ASSOC);
            } catch (PDOException $e) {
                // If insert fails (e.g., duplicate email), try to fetch by email
                if (strpos($e->getMessage(), 'Duplicate entry') !== false) {
                    $emailStmt = $conn->prepare("SELECT id, email, name, profile_image, verified, created_at, moderator FROM users WHERE email = :email");
                    $emailStmt->bindParam(':email', $email, PDO::PARAM_STR);
                    $emailStmt->execute();
                    $existingUser = $emailStmt->fetch(PDO::FETCH_ASSOC);
                    if ($existingUser) {
                        // Use existing user
                        $user = $existingUser;
                    } else {
                        http_response_code(500);
                        echo json_encode([
                            "success" => false,
                            "error" => "Failed to create user: " . $e->getMessage()
                        ]);
                        exit;
                    }
                } else {
                    http_response_code(500);
                    echo json_encode([
                        "success" => false,
                        "error" => "Database error: " . $e->getMessage()
                    ]);
                    exit;
                }
            }
            
            if (!$user) {
                http_response_code(500);
                echo json_encode([
                    "success" => false,
                    "error" => "Failed to create or retrieve user"
                ]);
                exit;
            }
        }
        
        // Get user's listing stats
        $stmt = $conn->prepare("
            SELECT 
                COALESCE(COUNT(*), 0) as total_listings,
                COALESCE(SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END), 0) as active_listings,
                COALESCE(SUM(CASE WHEN status = 'archived' THEN 1 ELSE 0 END), 0) as archived_listings
            FROM listings
            WHERE user_id = :user_id
        ");
        $stmt->bindParam(':user_id', $user_id, PDO::PARAM_STR);
        $stmt->execute();
        $listingStats = $stmt->fetch(PDO::FETCH_ASSOC);
        
        // Get user's message stats
        $stmt = $conn->prepare("
            SELECT COALESCE(COUNT(*), 0) as total_messages_sent
            FROM messages
            WHERE sender_id = :user_id
        ");
        $stmt->bindParam(':user_id', $user_id, PDO::PARAM_STR);
        $stmt->execute();
        $sentMessages = $stmt->fetch(PDO::FETCH_ASSOC);
        
        $stmt = $conn->prepare("
            SELECT COALESCE(COUNT(*), 0) as total_messages_received
            FROM messages
            WHERE receiver_id = :user_id
        ");
        $stmt->bindParam(':user_id', $user_id, PDO::PARAM_STR);
        $stmt->execute();
        $receivedMessages = $stmt->fetch(PDO::FETCH_ASSOC);
        
        // Get recent active listings (limit 5)
        $stmt = $conn->prepare("
            SELECT id, title, description, price, campus_location, created_at, image_url, status
            FROM listings
            WHERE user_id = :user_id
            ORDER BY created_at DESC
            LIMIT 5
        ");
        $stmt->bindParam(':user_id', $user_id, PDO::PARAM_STR);
        $stmt->execute();
        $recentListings = $stmt->fetchAll(PDO::FETCH_ASSOC);
        
        $response = [
            "success" => true,
            "data" => [
                "user" => $user,
                "stats" => [
                    "total_listings" => (int)$listingStats['total_listings'],
                    "active_listings" => (int)$listingStats['active_listings'],
                    "archived_listings" => (int)$listingStats['archived_listings'],
                    "messages_sent" => (int)$sentMessages['total_messages_sent'],
                    "messages_received" => (int)$receivedMessages['total_messages_received']
                ],
                "recent_listings" => $recentListings
            ]
        ];
        
        echo json_encode($response, JSON_PRETTY_PRINT);
    }

} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode([
        "success" => false,
        "error" => "Query failed: " . $e->getMessage()
    ]);
}
?>
