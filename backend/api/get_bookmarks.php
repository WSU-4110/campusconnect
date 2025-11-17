<?php
error_reporting(E_ERROR | E_PARSE);
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Headers: Content-Type");
header("Access-Control-Allow-Methods: GET, POST, OPTIONS");
header("Content-Type: application/json");
require_once __DIR__ . "/../config/database.php";
$db = new Database();
$conn = $db->getConnection();

$user_id = $_GET["user_id"] ?? null;

if (!$user_id) {
    echo json_encode(["error" => "Missing user_id"]);
    exit;
}

try {
    $stmt = $conn->prepare("
        SELECT listings.* 
        FROM bookmarks
        JOIN listings ON bookmarks.listing_id = listings.id
        WHERE bookmarks.user_id = :user_id
        ORDER BY bookmarks.created_at DESC
    ");

    $stmt->bindParam(":user_id", $user_id);
    $stmt->execute();

    $bookmarkedListings = $stmt->fetchAll(PDO::FETCH_ASSOC);

    echo json_encode($bookmarkedListings);

} catch (Exception $e) {
    echo json_encode(["error" => $e->getMessage()]);
}
?>