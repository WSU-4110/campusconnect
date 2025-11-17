<?php
error_reporting(E_ERROR | E_PARSE); // Prevent warnings from breaking JSON output
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Headers: Content-Type");
header("Access-Control-Allow-Methods: GET, POST, OPTIONS");
header("Content-Type: application/json");
require_once __DIR__ . "/../config/database.php";
$db = new Database();
$conn = $db->getConnection();

$user_id = $_GET["user_id"] ?? null;
$listing_id = $_GET["listing_id"] ?? null;

if (!$user_id || !$listing_id) {
    echo json_encode(["bookmarked" => false]);
    exit;
}

try {
    $stmt = $conn->prepare("SELECT id FROM bookmarks WHERE user_id = :user_id AND listing_id = :listing_id");
    $stmt->bindParam(":user_id", $user_id);
    $stmt->bindParam(":listing_id", $listing_id);
    $stmt->execute();

    echo json_encode(["bookmarked" => $stmt->rowCount() > 0]);
} catch (Exception $e) {
    echo json_encode(["bookmarked" => false]);
}
?>