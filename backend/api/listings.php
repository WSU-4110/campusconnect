<?php
header("Access-Control-Allow-Origin: *");  // allow any origin
header("Access-Control-Allow-Methods: GET, POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization");
header("Content-Type: application/json; charset=UTF-8");

require_once __DIR__ . '/../config/database.php';  // adjust path if needed

$dbClass = new Database();
$conn = $dbClass->getConnection();

if (!$conn) {
    http_response_code(500);
    echo json_encode(["error" => "DB connection failed"]);
    exit;
}

try {
    // Adjust `status = 'active'` if your schema uses different value
    $stmt = $conn->prepare("SELECT id, user_id, title, description, price, campus_location, created_at FROM listings WHERE status = :status ORDER BY created_at DESC");
    $activeStatus = 'active';  
    $stmt->bindParam(':status', $activeStatus);
    $stmt->execute();
    
    $listings = $stmt->fetchAll(PDO::FETCH_ASSOC);

    // Wrap them in a data envelope
    $response = [
        "success" => true,
        "data" => $listings,
        "count" => count($listings)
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
