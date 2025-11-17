<?php
header("Access-Control-Allow-Origin: *");  
header("Access-Control-Allow-Methods: GET, POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization");
header("Content-Type: application/json; charset=UTF-8");

require_once __DIR__ . '/../config/database.php';

$dbClass = new Database();
$conn = $dbClass->getConnection();

if (!$conn) {
    http_response_code(500);
    echo json_encode(["error" => "DB connection failed"]);
    exit;
}

try {
    // If you want all messages:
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

    $response = [
        "success" => true,
        "data" => $messages,
        "count" => count($messages)
    ];

    echo json_encode($response, JSON_PRETTY_PRINT);

} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode([
        "success" => false,
        "error" => "Query failed: " . $e->getMessage()
    ]);
}
?>
