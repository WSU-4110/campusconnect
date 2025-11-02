<?php

/**
 * Input validation utilities
 */

function validateString(string $value, int $minLength = 1, int $maxLength = 1000, string $fieldName = 'field'): string
{
    $trimmed = trim($value);
    
    if (strlen($trimmed) < $minLength) {
        http_response_code(400);
        echo json_encode([
            'success' => false,
            'error' => "{$fieldName} must be at least {$minLength} character(s) long"
        ]);
        exit;
    }
    
    if (strlen($trimmed) > $maxLength) {
        http_response_code(400);
        echo json_encode([
            'success' => false,
            'error' => "{$fieldName} must be no more than {$maxLength} character(s) long"
        ]);
        exit;
    }
    
    return $trimmed;
}

function validateEmail(string $email): string
{
    $trimmed = trim($email);
    
    if (!filter_var($trimmed, FILTER_VALIDATE_EMAIL)) {
        http_response_code(400);
        echo json_encode([
            'success' => false,
            'error' => 'Invalid email format'
        ]);
        exit;
    }
    
    if (strlen($trimmed) > 255) {
        http_response_code(400);
        echo json_encode([
            'success' => false,
            'error' => 'Email address is too long'
        ]);
        exit;
    }
    
    return $trimmed;
}

function validatePrice($price, bool $allowZero = true): string
{
    if ($price === '' || $price === null) {
        return '0.00';
    }
    
    $numeric = (float) $price;
    
    if ($numeric < 0) {
        http_response_code(400);
        echo json_encode([
            'success' => false,
            'error' => 'Price cannot be negative'
        ]);
        exit;
    }
    
    if (!$allowZero && $numeric === 0.0) {
        http_response_code(400);
        echo json_encode([
            'success' => false,
            'error' => 'Price must be greater than zero'
        ]);
        exit;
    }
    
    return number_format($numeric, 2, '.', '');
}

function validateInteger($value, string $fieldName = 'field', int $min = null, int $max = null): int
{
    if (!is_numeric($value)) {
        http_response_code(400);
        echo json_encode([
            'success' => false,
            'error' => "{$fieldName} must be a valid integer"
        ]);
        exit;
    }
    
    $intValue = (int) $value;
    
    if ($min !== null && $intValue < $min) {
        http_response_code(400);
        echo json_encode([
            'success' => false,
            'error' => "{$fieldName} must be at least {$min}"
        ]);
        exit;
    }
    
    if ($max !== null && $intValue > $max) {
        http_response_code(400);
        echo json_encode([
            'success' => false,
            'error' => "{$fieldName} must be no more than {$max}"
        ]);
        exit;
    }
    
    return $intValue;
}

function sanitizeHtml(string $text): string
{
    // Basic HTML sanitization - strip tags but preserve basic formatting
    // For production, consider using HTMLPurifier or similar
    return htmlspecialchars($text, ENT_QUOTES, 'UTF-8');
}


