<?php

class Database {
    private $host;
    private $database;
    private $username;
    private $password;
    private $port;

    public function __construct() {
        $this->hydrateConfig();
    }

    private function hydrateConfig(): void {
        $this->maybeLoadEnv();

        $this->host = getenv('DB_HOST') ?: 'db';
        $this->database = getenv('DB_DATABASE') ?: 'campusconnect_db';
        $this->username = getenv('DB_USERNAME') ?: 'campususer';
        $this->password = getenv('DB_PASSWORD') ?: 'default';
        $this->port = getenv('DB_PORT') ?: '3306';

        if ($this->host === 'db' && function_exists('gethostbyname')) {
            $resolved = @gethostbyname($this->host);
            if ($resolved === $this->host) {
                // Fallback automatically when the Docker hostname is unavailable (e.g. local dev without containers).
                $this->host = '127.0.0.1';
            }
        }
    }

    private function maybeLoadEnv(): void {
        if (function_exists('loadBackendEnv')) {
            loadBackendEnv();
            return;
        }

        $envPath = __DIR__ . '/../.env';
        if (!is_readable($envPath)) {
            return;
        }

        $values = parse_ini_file($envPath, false, INI_SCANNER_RAW);
        if (!is_array($values)) {
            return;
        }

        foreach ($values as $key => $value) {
            if (getenv($key) === false) {
                putenv(sprintf('%s=%s', $key, $value === false ? '' : $value));
            }
        }
    }

    private function createConnection(array $config) {
        $dsn = sprintf(
            'mysql:host=%s;dbname=%s;port=%s;charset=utf8mb4',
            $config['host'],
            $config['database'],
            $config['port']
        );

        $options = [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_TIMEOUT => 5,
        ];

        return new PDO($dsn, $config['username'], $config['password'], $options);
    }

    public function getConnection() {
        $config = [
            'host' => $this->host,
            'database' => $this->database,
            'username' => $this->username,
            'password' => $this->password,
            'port' => $this->port,
        ];

        try {
            return $this->createConnection($config);
        } catch (PDOException $primaryException) {
            if ($config['host'] !== '127.0.0.1' && $this->shouldRetryWithLocalhost($primaryException)) {
                $config['host'] = '127.0.0.1';
                try {
                    return $this->createConnection($config);
                } catch (PDOException $secondaryException) {
                    $this->reportConnectionError($secondaryException);
                    return null;
                }
            }

            $this->reportConnectionError($primaryException);
            return null;
        }
    }

    private function shouldRetryWithLocalhost(PDOException $exception): bool {
        $code = (int) $exception->getCode();
        if ($code === 2002) {
            return true;
        }

        $message = $exception->getMessage();
        return stripos($message, 'SQLSTATE[HY000] [2002]') !== false
            || stripos($message, 'getaddrinfo failed') !== false
            || stripos($message, 'Name or service not known') !== false;
    }

    private function reportConnectionError(PDOException $exception): void {
        // Log detailed error for debugging, but don't expose to user
        error_log('Database connection error: ' . $exception->getMessage());
        error_log('Connection error code: ' . $exception->getCode());
        // Don't echo the error - let the calling code handle it
    }
}
