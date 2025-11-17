<?php
error_reporting(E_ERROR | E_PARSE); // Prevent warnings from breaking JSON output
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Headers: Content-Type");
header("Access-Control-Allow-Methods: GET, POST, OPTIONS");
header("Content-Type: application/json");
require_once __DIR__ . "/../config/database.php";
$db = new Database();
$conn = $db->getConnection();

$input = json_decode(file_get_contents("php://input"), true);

$user_id = $input["user_id"] ?? null;
$listing_id = $input["listing_id"] ?? null;

if (!$user_id || !$listing_id) {
    echo json_encode(["success" => false, "error" => "Missing user_id or listing_id"]);
    exit;
}

try {
    // Check if bookmark exists
    $check = $conn->prepare("SELECT id FROM bookmarks WHERE user_id = :user_id AND listing_id = :listing_id");
    $check->bindParam(":user_id", $user_id);
    $check->bindParam(":listing_id", $listing_id);
    $check->execute();

    if ($check->rowCount() > 0) {
        // Remove bookmark
        $delete = $conn->prepare("DELETE FROM bookmarks WHERE user_id = :user_id AND listing_id = :listing_id");
        $delete->bindParam(":user_id", $user_id);
        $delete->bindParam(":listing_id", $listing_id);
        $delete->execute();

        echo json_encode(["success" => true, "bookmarked" => false]);
    } else {
        // Add new bookmark
        $insert = $conn->prepare("INSERT INTO bookmarks (user_id, listing_id) VALUES (:user_id, :listing_id)");
        $insert->bindParam(":user_id", $user_id);
        $insert->bindParam(":listing_id", $listing_id);
        $insert->execute();

        echo json_encode(["success" => true, "bookmarked" => true]);
    }

} catch (Exception $e) {
    echo json_encode(["success" => false, "error" => $e->getMessage()]);
}
?>