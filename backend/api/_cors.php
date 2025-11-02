<?php

/**
 * Centralized CORS handling
 * Sets appropriate CORS headers based on environment configuration
 */
function setCorsHeaders(): void
{
    $allowedOrigin = env('ALLOWED_ORIGIN', 'http://localhost:3000');
    
    header("Access-Control-Allow-Origin: {$allowedOrigin}");
    header("Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS");
    header("Access-Control-Allow-Headers: Content-Type, Authorization");
    header("Access-Control-Allow-Credentials: true");
    header("Content-Type: application/json; charset=UTF-8");
}

/**
 * Handle preflight OPTIONS requests
 */
function handleCorsPreflight(): void
{
    if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
        setCorsHeaders();
        http_response_code(200);
        exit;
    }
}