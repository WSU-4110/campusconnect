<?php
class Database {
    private $host = 'host.docker.internal';  // host machine from inside container
    private $port = 3406;                    // mapped port from docker-compose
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
        } catch (PDOException $e) {
            // You can log this if you want, but the API already shows "DB connection failed"
            echo "Connection error: " . $e->getMessage();
            return null;
        }
    }
}
?>

