<?php
// Observer Pattern Implementation
// Subject interface - handles observing users and their notifications
interface ChatManager {
    public function attach(UserSession $session);
    public function detach(UserSession $session);
    public function notify();
}

// Observer interface - allows for update of messages sent between users
interface UserSession {
    public function update($message);
}

// Concrete Subject - Message service implementation
class MessageService implements ChatManager {
    private array $sessions = [];
    private string $latestMessage = "";

    public function attach(UserSession $session) { // create "session"
        $this->sessions[] = $session;
    }

    public function detach(UserSession $session) { // remove "session"
        $this->sessions = array_filter($this->sessions, function($s) use ($session) {
            return $s !== $session;
        });
    }

    public function notify() { // notify all observers
        foreach ($this->sessions as $session) {
            $session->update($this->latestMessage);
        }
    }

    public function sendMessage($message) { // trigger notification
        $this->latestMessage = $message;
        $this->notify();
    }
}

// Concrete Observer - User session implementation
class ChatUserSession implements UserSession {
    private string $username;
    private array $receivedMessages = [];

    public function __construct($username) {
        $this->username = $username;
    }

    public function update($message) {
        $this->receivedMessages[] = $message;
        echo "User {$this->username} received: {$message}\n";
    }

    public function getMessages() {
        return $this->receivedMessages;
    }
}

// Example usage
$messageService = new MessageService();

$user1 = new ChatUserSession("Alice");
$user2 = new ChatUserSession("Bob");
$user3 = new ChatUserSession("Charlie");

$messageService->attach($user1);
$messageService->attach($user2);
$messageService->attach($user3);

$messageService->sendMessage("Hello everyone!");
$messageService->sendMessage("How are you all doing?");

$messageService->detach($user2);

$messageService->sendMessage("Bob left the chat");
?>

