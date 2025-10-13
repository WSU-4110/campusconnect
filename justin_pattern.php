<?php
interface ChatManager { // handles observing users and their notifications

    public function attach(UserSession $session);
    public function detach(UserSession $session);
    public function notify();
}

interface UserSession { // allows for update of messages sent between users

    public function update($message);
}

class MessageService implements ChatManager {   // Messaage service implementation

    private array $sessions = [];
    private string $latestMessage = "";

    public function attach(UserSession $session) {  // create "session"
        $this->sessions[] = $session;
    }

    public function detach(UserSession $session) {
        $this->sessions = array_filter($this->sessions, fn($obs) => $obs !== $session); // remove session
    }

    public function addMessage(string $message) {   // add mesage to session
        $this->latestMessage = $message;
        $this->notify();
    }

    public function notify() {  // notify users in the session
        foreach ($this->sessions as $session) {
            $session->update($this->latestMessage);
        }
    }
}

class ChatWindow implements UserSession {   //display messages

    private string $name;

    public function __construct(string $name) {
        $this->name = $name;
    }

    public function update($message) {
        echo "{$this->name} received new message: {$message}\n";
    }
}