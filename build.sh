#!/bin/bash
# build.sh — runs frontend build + tests even when called from repo root

# Move into the frontend folder
cd frontend || exit

echo "Installing dependencies..."
npm install --legacy-peer-deps

echo "Building frontend..."
npm run build

echo "Running Jest tests..."
npm test -- --watchAll=false
