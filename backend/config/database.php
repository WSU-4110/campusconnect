<?php
class Database {
    private $host = 'db';
    private $database = 'campusconnect_db';
    private $username = 'campususer';
    private $password = 'default';
    
    public function getConnection() {
        try {
            $connection = new PDO(
                "mysql:host=" . $this->host . ";dbname=" . $this->database,
                $this->username,
                $this->password
            );
            return $connection;
        } catch(PDOException $e) {
            echo "Connection error: " . $e->getMessage();
            return null;
        }
    }
}
?>

