<?php
require_once __DIR__ . '/_cors.php';
require_once __DIR__ . '/_bootstrap.php';

handleCorsPreflight();
setCorsHeaders();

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
            "SELECT l.id, l.user_id, l.category_id, c.name AS category_name, c.slug AS category_slug,
                    l.title, l.description, l.price, l.campus_location, l.created_at
             FROM listings l
             INNER JOIN categories c ON c.id = l.category_id
             WHERE l.id = :id AND l.status = 'active'"
        );
        $stmt->bindParam(':id', $_GET['id'], PDO::PARAM_INT);
        $stmt->execute();
        $listing = $stmt->fetch(PDO::FETCH_ASSOC);

        if ($listing) {
            $images = fetchImagesForListingIds($conn, [$listing['id']]);
            $listing['images'] = $images[$listing['id']] ?? [];
            echo json_encode([
                "success" => true,
                "data" => $listing
            ], JSON_PRETTY_PRINT);
        } else {
            http_response_code(404);
            echo json_encode(["success" => false, "error" => "Listing not found"]);
        }
    } elseif (isset($_GET['scope']) && $_GET['scope'] === 'mine') {
        $user = requireAuthenticatedUser($conn);

        $stmt = $conn->prepare(
            "SELECT l.id, l.user_id, l.category_id, c.name AS category_name, c.slug AS category_slug,
                    l.title, l.description, l.price, l.campus_location, l.status, l.created_at
             FROM listings l
             INNER JOIN categories c ON c.id = l.category_id
             WHERE l.user_id = :user_id AND l.status != 'deleted'
             ORDER BY l.created_at DESC"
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
        // --- All listings with optional filters and pagination ---
        $search = isset($_GET['q']) ? trim($_GET['q']) : '';
        $campus = isset($_GET['campus']) ? trim($_GET['campus']) : '';
        $minPriceInput = $_GET['minPrice'] ?? '';
        $maxPriceInput = $_GET['maxPrice'] ?? '';
        $categoryParam = isset($_GET['category']) ? trim($_GET['category']) : '';
        
        // Pagination parameters
        $page = isset($_GET['page']) ? max(1, (int) $_GET['page']) : 1;
        $limit = isset($_GET['limit']) ? min(max(1, (int) $_GET['limit']), 100) : 50; // Max 100 per page
        $offset = ($page - 1) * $limit;

        $minPrice = is_numeric($minPriceInput) ? (float) $minPriceInput : null;
        $maxPrice = is_numeric($maxPriceInput) ? (float) $maxPriceInput : null;

        if ($minPrice !== null && $maxPrice !== null && $minPrice > $maxPrice) {
            [$minPrice, $maxPrice] = [$maxPrice, $minPrice];
        }

        $query = "SELECT l.id, l.user_id, l.category_id, c.name AS category_name, c.slug AS category_slug,
                         l.title, l.description, l.price, l.campus_location, l.created_at
                  FROM listings l
                  INNER JOIN categories c ON c.id = l.category_id
                  WHERE l.status = 'active'";
        $clauses = [];
        $params = [];
        $paramTypes = [];

        if ($search !== '') {
            $clauses[] = "(l.title LIKE :search OR l.description LIKE :search)";
            $params[':search'] = '%' . $search . '%';
            $paramTypes[':search'] = PDO::PARAM_STR;
        }

        if ($campus !== '') {
            $clauses[] = "l.campus_location = :campus";
            $params[':campus'] = $campus;
            $paramTypes[':campus'] = PDO::PARAM_STR;
        }

        if ($minPrice !== null) {
            $clauses[] = "l.price >= :minPrice";
            $params[':minPrice'] = number_format($minPrice, 2, '.', '');
            $paramTypes[':minPrice'] = PDO::PARAM_STR;
        }

        if ($maxPrice !== null) {
            $clauses[] = "l.price <= :maxPrice";
            $params[':maxPrice'] = number_format($maxPrice, 2, '.', '');
            $paramTypes[':maxPrice'] = PDO::PARAM_STR;
        }

        if ($categoryParam !== '') {
            if (ctype_digit($categoryParam)) {
                $clauses[] = "l.category_id = :categoryId";
                $params[':categoryId'] = (int) $categoryParam;
                $paramTypes[':categoryId'] = PDO::PARAM_INT;
            } else {
                $clauses[] = "c.slug = :categorySlug";
                $params[':categorySlug'] = $categoryParam;
                $paramTypes[':categorySlug'] = PDO::PARAM_STR;
            }
        }

        if (!empty($clauses)) {
            $query .= ' AND ' . implode(' AND ', $clauses);
        }

        // Get total count for pagination (before adding LIMIT/OFFSET)
        $countQuery = "SELECT COUNT(*) as total FROM listings l INNER JOIN categories c ON c.id = l.category_id WHERE l.status = 'active'";
        if (!empty($clauses)) {
            $countQuery .= ' AND ' . implode(' AND ', $clauses);
        }
        
        $countStmt = $conn->prepare($countQuery);
        foreach ($params as $placeholder => $value) {
            $type = $paramTypes[$placeholder] ?? PDO::PARAM_STR;
            $countStmt->bindValue($placeholder, $value, $type);
        }
        $countStmt->execute();
        $totalCount = (int) $countStmt->fetch(PDO::FETCH_ASSOC)['total'];

        $query .= ' ORDER BY l.created_at DESC LIMIT :limit OFFSET :offset';

        $stmt = $conn->prepare($query);

        foreach ($params as $placeholder => $value) {
            $type = $paramTypes[$placeholder] ?? PDO::PARAM_STR;
            $stmt->bindValue($placeholder, $value, $type);
        }
        
        $stmt->bindValue(':limit', $limit, PDO::PARAM_INT);
        $stmt->bindValue(':offset', $offset, PDO::PARAM_INT);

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
            "total" => $totalCount,
            "page" => $page,
            "limit" => $limit,
            "totalPages" => ceil($totalCount / $limit),
            "filters" => [
                "q" => $search,
                "campus" => $campus,
                "minPrice" => $minPrice !== null ? number_format($minPrice, 2, '.', '') : null,
                "maxPrice" => $maxPrice !== null ? number_format($maxPrice, 2, '.', '') : null,
                "category" => $categoryParam !== '' ? $categoryParam : null,
            ]
        ], JSON_PRETTY_PRINT);
    }
} catch (PDOException $e) {
    error_log('Listings API error: ' . $e->getMessage());
    http_response_code(500);
    echo json_encode([
        "success" => false,
        "error" => "An error occurred while processing your request"
    ]);
}
?>
