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

require_once __DIR__ . '/_bootstrap.php';

function fetchImagesForListingIds(PDO $conn, array $listingIds): array
{
    if (empty($listingIds)) {
        return [];
    }

    $placeholders = implode(',', array_fill(0, count($listingIds), '?'));
    $query = "SELECT listing_id, image_url
              FROM listing_images
              WHERE listing_id IN ($placeholders)
              ORDER BY id ASC";
    $stmt = $conn->prepare($query);
    $stmt->execute($listingIds);

    $imagesByListing = [];
    while ($row = $stmt->fetch(PDO::FETCH_ASSOC)) {
        $listingId = (int) $row['listing_id'];
        if (!isset($imagesByListing[$listingId])) {
            $imagesByListing[$listingId] = [];
        }
        $imagesByListing[$listingId][] = $row['image_url'];
    }

    return $imagesByListing;
}

$dbClass = new Database();
$conn = $dbClass->getConnection();

if (!$conn) {
    http_response_code(500);
    echo json_encode(["success" => false, "error" => "DB connection failed"]);
    exit;
}

try {
    if (isset($_GET['id'])) {
        // --- Single listing ---
        $stmt = $conn->prepare(
            "SELECT id, user_id, title, description, price, campus_location, created_at
             FROM listings
             WHERE id = :id AND status = 'active'"
        );
        $stmt->bindParam(':id', $_GET['id'], PDO::PARAM_INT);
        $stmt->execute();
        $listing = $stmt->fetch(PDO::FETCH_ASSOC);

        if ($listing) {
            $images = fetchImagesForListingIds($conn, [$listing['id']]);
            $listing['images'] = $images[$listing['id']] ?? [];
            echo json_encode($listing, JSON_PRETTY_PRINT);
        } else {
            http_response_code(404);
            echo json_encode(["success" => false, "error" => "Listing not found"]);
        }
    } elseif (isset($_GET['scope']) && $_GET['scope'] === 'mine') {
        $user = requireAuthenticatedUser($conn);

        $stmt = $conn->prepare(
            "SELECT id, user_id, title, description, price, campus_location, status, created_at
             FROM listings
             WHERE user_id = :user_id AND status != 'deleted'
             ORDER BY created_at DESC"
        );
        $stmt->bindParam(':user_id', $user['id'], PDO::PARAM_INT);
        $stmt->execute();
        $listings = $stmt->fetchAll(PDO::FETCH_ASSOC);

        if (!empty($listings)) {
            $images = fetchImagesForListingIds($conn, array_column($listings, 'id'));
            foreach ($listings as &$listing) {
                $listingId = (int) $listing['id'];
                $listing['images'] = $images[$listingId] ?? [];
            }
            unset($listing);
        }

        echo json_encode([
            "success" => true,
            "data" => $listings,
            "count" => count($listings)
        ], JSON_PRETTY_PRINT);
    } else {
        // --- All listings with optional filters ---
        $search = isset($_GET['q']) ? trim($_GET['q']) : '';
        $campus = isset($_GET['campus']) ? trim($_GET['campus']) : '';
        $minPriceInput = $_GET['minPrice'] ?? '';
        $maxPriceInput = $_GET['maxPrice'] ?? '';

        $minPrice = is_numeric($minPriceInput) ? (float) $minPriceInput : null;
        $maxPrice = is_numeric($maxPriceInput) ? (float) $maxPriceInput : null;

        if ($minPrice !== null && $maxPrice !== null && $minPrice > $maxPrice) {
            [$minPrice, $maxPrice] = [$maxPrice, $minPrice];
        }

        $query = "SELECT id, user_id, title, description, price, campus_location, created_at
                  FROM listings
                  WHERE status = 'active'";
        $clauses = [];
        $params = [];

        if ($search !== '') {
            $clauses[] = "(title LIKE :search OR description LIKE :search)";
            $params[':search'] = '%' . $search . '%';
        }

        if ($campus !== '') {
            $clauses[] = "campus_location = :campus";
            $params[':campus'] = $campus;
        }

        if ($minPrice !== null) {
            $clauses[] = "price >= :minPrice";
            $params[':minPrice'] = number_format($minPrice, 2, '.', '');
        }

        if ($maxPrice !== null) {
            $clauses[] = "price <= :maxPrice";
            $params[':maxPrice'] = number_format($maxPrice, 2, '.', '');
        }

        if (!empty($clauses)) {
            $query .= ' AND ' . implode(' AND ', $clauses);
        }

        $query .= ' ORDER BY created_at DESC';

        $stmt = $conn->prepare($query);

        foreach ($params as $placeholder => $value) {
            $stmt->bindValue($placeholder, $value, PDO::PARAM_STR);
        }

        $stmt->execute();
        $listings = $stmt->fetchAll(PDO::FETCH_ASSOC);

        if (!empty($listings)) {
            $images = fetchImagesForListingIds($conn, array_column($listings, 'id'));
            foreach ($listings as &$listing) {
                $listingId = (int) $listing['id'];
                $listing['images'] = $images[$listingId] ?? [];
            }
            unset($listing);
        }

        echo json_encode([
            "success" => true,
            "data" => $listings,
            "count" => count($listings),
            "filters" => [
                "q" => $search,
                "campus" => $campus,
                "minPrice" => $minPrice !== null ? number_format($minPrice, 2, '.', '') : null,
                "maxPrice" => $maxPrice !== null ? number_format($maxPrice, 2, '.', '') : null,
            ]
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
