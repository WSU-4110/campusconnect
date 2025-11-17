package com.example.campusconnect12;

import android.content.Context;
import android.content.SharedPreferences;
import java.util.HashSet;
import java.util.Set;

public class FavoritesManager {
    private static final String PREFS_NAME = "CampusConnectFavorites";
    private static final String KEY_FAVORITES = "favorite_listing_ids";
    private static FavoritesManager instance;

    private SharedPreferences prefs;
    private Set<String> favoriteIds;
    private Set<FavoritesUpdateListener> listeners = new HashSet<>();

    private FavoritesManager(Context context) {
        prefs = context.getApplicationContext().getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        loadFavorites();
    }

    public static synchronized FavoritesManager getInstance(Context context) {
        if (instance == null) {
            instance = new FavoritesManager(context);
        }
        return instance;
    }

    private void loadFavorites() {
        favoriteIds = new HashSet<>(prefs.getStringSet(KEY_FAVORITES, new HashSet<>()));
    }

    public boolean toggleFavorite(int listingId) {
        String id = String.valueOf(listingId);
        boolean newState;
        if (favoriteIds.contains(id)) {
            favoriteIds.remove(id);
            saveFavorites();
            newState = false;
        } else {
            favoriteIds.add(id);
            saveFavorites();
            newState = true;
        }
        notifyListeners();
        return newState;
    }

    public boolean isFavorite(int listingId) {
        return favoriteIds.contains(String.valueOf(listingId));
    }

    public Set<String> getAllFavoriteIds() {
        return new HashSet<>(favoriteIds);
    }

    public void removeFavorite(int listingId) {
        favoriteIds.remove(String.valueOf(listingId));
        saveFavorites();
    }

    private void saveFavorites() {
        prefs.edit().putStringSet(KEY_FAVORITES, favoriteIds).apply();
    }

    public void addListener(FavoritesUpdateListener listener) {
        listeners.add(listener);
    }

    public void removeListener(FavoritesUpdateListener listener) {
        listeners.remove(listener);
    }

    private void notifyListeners() {
        for (FavoritesUpdateListener listener : listeners) {
            listener.onFavoritesChanged();
        }
    }
}