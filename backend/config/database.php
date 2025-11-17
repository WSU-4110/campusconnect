<?php
class Database {
    private $host = 'host.docker.internal';  // <-- FIXED
    private $port = 3406;                    // <-- IMPORTANT
    private $database = 'campusconnect_db';
    private $username = 'campususer';
    private $password = 'default';
    
    public function getConnection() {
        try {
            $dsn = "mysql:host={$this->host};port={$this->port};dbname={$this->database};charset=utf8mb4";

            $connection = new PDO($dsn, $this->username, $this->password, [
                PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION
            ]);

            return $connection;
        } catch(PDOException $e) {
            echo "Connection error: " . $e->getMessage();
            return null;
        }
    }
}
?>
