<?php
// --- CORS ---
header("Access-Control-Allow-Origin: http://localhost:3000");
header("Access-Control-Allow-Methods: GET, POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization");
header("Content-Type: application/json; charset=UTF-8");

// Handle preflight
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

// ✅ Include database connection first
require_once __DIR__ . '/../config/database.php';

$dbClass = new Database();
$conn = $dbClass->getConnection();

if (!$conn) {
    http_response_code(500);
    echo json_encode(["success" => false, "error" => "DB connection failed"]);
    exit;
}

try {
    // Determine request type
    if (isset($_GET['id'])) {
        // --- Single listing ---
        $stmt = $conn->prepare("
            SELECT id, user_id, title, description, price, campus_location, created_at, image_url
            FROM listings
            WHERE id = :id AND status = 'active'
        ");
        $stmt->bindParam(':id', $_GET['id'], PDO::PARAM_INT);
        $stmt->execute();
        $listing = $stmt->fetch(PDO::FETCH_ASSOC);

        if ($listing) {
            echo json_encode($listing, JSON_PRETTY_PRINT);
        } else {
            http_response_code(404);
            echo json_encode([
                "success" => false,
                "error" => "Listing not found"
            ]);
        }

    } elseif (isset($_GET['user_id'])) {
        // --- User's listings ---
        $stmt = $conn->prepare("
            SELECT id, user_id, title, description, price, campus_location, status, created_at, image_url
            FROM listings
            WHERE user_id = :user_id
            ORDER BY created_at DESC
        ");
        $stmt->bindParam(':user_id', $_GET['user_id'], PDO::PARAM_STR);
        $stmt->execute();
        $listings = $stmt->fetchAll(PDO::FETCH_ASSOC);

        echo json_encode([
            "success" => true,
            "data" => $listings,
            "count" => count($listings)
        ], JSON_PRETTY_PRINT);

    } else {
        // --- All listings ---
        // Select all columns including category_id if it exists
        $stmt = $conn->prepare("
            SELECT id, user_id, title, description, price, campus_location, created_at, image_url
            FROM listings
            WHERE status = 'active'
            ORDER BY created_at DESC
        ");
        $stmt->execute();
        $listings = $stmt->fetchAll(PDO::FETCH_ASSOC);

        echo json_encode([
            "success" => true,
            "data" => $listings,
            "count" => count($listings)
        ], JSON_PRETTY_PRINT);
    }

} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode([
        "success" => false,
        "error" => "Query failed: " . $e->getMessage()
    ]);
}
?>