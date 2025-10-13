package com.example.hwthing;

import java.util.ArrayList;
import java.util.List;

// Observer Interface, anyone who wants to be notified implements this
interface Observer {
    void update(String listingTitle, String changeType);
}

// Subject Interface, the thing being watched
interface Subject {
    void attach(Observer observer);
    void detach(Observer observer);
    void notifyObservers(String changeType);
}

// Listing class, the actual listing that students watch
class Listing implements Subject {
    private String title;
    private String description;
    private double price;
    private String category;
    private boolean isActive;
    private List<Observer> observers;

    public Listing(String title, String description, double price, String category) {
        this.title = title;
        this.description = description;
        this.price = price;
        this.category = category;
        this.isActive = true;
        this.observers = new ArrayList<>();
    }

    // Add an observer (student who favorited)
    @Override
    public void attach(Observer observer) {
        observers.add(observer);
    }

    // Remove an observer
    @Override
    public void detach(Observer observer) {
        observers.remove(observer);
    }

    // Notify all observers when a listing changes
    @Override
    public void notifyObservers(String changeType) {
        for (Observer observer : observers) {
            observer.update(this.title, changeType);
        }
    }

    // Edit listing
    public void editListing(String newDescription, double newPrice) {
        this.description = newDescription;
        this.price = newPrice;
        notifyObservers("EDITED");
    }

    // Remove listing
    public void removeListing() {
        this.isActive = false;
        notifyObservers("REMOVED");
    }

    // Getters
    public String getTitle() {
        return title;
    }

    public String getDescription() {
        return description;
    }

    public double getPrice() {
        return price;
    }

    public boolean isActive() {
        return isActive;
    }
}

// Concrete Observer (NotificationService, sends actual notifications)
class NotificationService implements Observer {
    private String serviceName;

    public NotificationService(String serviceName) {
        this.serviceName = serviceName;
    }

    @Override
    public void update(String listingTitle, String changeType) {
        sendNotification(listingTitle, changeType);
    }

    private void sendNotification(String listingTitle, String changeType) {
        System.out.println("[" + serviceName + "] Notification sent:");
        System.out.println("  Listing: " + listingTitle);
        System.out.println("  Change: " + changeType);
        System.out.println("  Notifying all interested students...\n");
    }
}

// Another Concrete Observer (EmailNotification)
class EmailNotification implements Observer {

    @Override
    public void update(String listingTitle, String changeType) {
        sendEmail(listingTitle, changeType);
    }

    private void sendEmail(String listingTitle, String changeType) {
        System.out.println("[Email Service] Sending email:");
        System.out.println("  Subject: Listing Updated - " + listingTitle);
        System.out.println("  Body: This listing was " + changeType);
        System.out.println("  (Sent to any user who favorited this item)\n");
    }
}

// main
public class ListingManagementDemo {
    public static void main(String[] args) {
        // Create a listing
        Listing exampleListing = new Listing(
                "Listing title",
                "This is the description for the listing",
                10.00,
                "Other"
        );

        // Create notification services (observers)
        NotificationService pushNotification = new NotificationService("Push notification");
        EmailNotification emailService = new EmailNotification();

        // Students favorite the listing (attach observers)
        exampleListing.attach(pushNotification);
        exampleListing.attach(emailService);

        System.out.println("=== Seller edited the listing ===");
        exampleListing.editListing("New description for the item listing from before", 5.00);

        System.out.println("=== Seller removed the listing ===");
        exampleListing.removeListing();
    }
}
