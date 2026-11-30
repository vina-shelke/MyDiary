#!/usr/bin/env bash

# ==============================================================================
# MyDiary - Unified Development Server Startup Script
# Starts both the Spring Boot backend and Vite React frontend.
# ==============================================================================

set -e

# Set Java 21 Home if available via Homebrew
if [ -d "/opt/homebrew/opt/openjdk@21" ]; then
  export JAVA_HOME="/opt/homebrew/opt/openjdk@21"
  export PATH="$JAVA_HOME/bin:/opt/homebrew/bin:$PATH"
fi

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BACKEND_DIR="$SCRIPT_DIR/backend"
FRONTEND_DIR="$SCRIPT_DIR/frontend"

echo "==========================================================="
echo "               Starting MyDiary Application                "
echo "==========================================================="

# Cleanup handler on exit
cleanup() {
  echo ""
  echo "Shutting down MyDiary servers..."
  if [ -n "$BACKEND_PID" ]; then
    kill "$BACKEND_PID" 2>/dev/null || true
  fi
  if [ -n "$FRONTEND_PID" ]; then
    kill "$FRONTEND_PID" 2>/dev/null || true
  fi
  if [ -n "$STUDIO_PID" ]; then
    kill "$STUDIO_PID" 2>/dev/null || true
  fi
  exit 0
}

trap cleanup SIGINT SIGTERM EXIT

# 1. Start Backend if not already running on port 8080
if lsof -i :8080 >/dev/null 2>&1; then
  echo "[✓] Backend is already running on port 8080"
else
  echo "[i] Starting Spring Boot Backend on http://127.0.0.1:8080..."
  cd "$BACKEND_DIR"
  if [ -f "target/mydiary-backend-0.0.1-SNAPSHOT.jar" ]; then
    java -jar target/mydiary-backend-0.0.1-SNAPSHOT.jar &
    BACKEND_PID=$!
  else
    mvn spring-boot:run &
    BACKEND_PID=$!
  fi
  echo "[✓] Backend started with PID $BACKEND_PID"
fi

# 2. Start Frontend if not already running on port 5174
if lsof -i :5174 >/dev/null 2>&1; then
  echo "[✓] Frontend is already running on http://127.0.0.1:5174"
else
  echo "[i] Starting Frontend on http://127.0.0.1:5174..."
  cd "$FRONTEND_DIR"
  npm run dev -- --host 127.0.0.1 --port 5174 &
  FRONTEND_PID=$!
  echo "[✓] Frontend started with PID $FRONTEND_PID"
fi

# 3. Start Visual UI Studio if not already running on port 5188
if lsof -i :5188 >/dev/null 2>&1; then
  echo "[✓] Visual Studio is already running on http://127.0.0.1:5188"
else
  echo "[i] Starting Visual Studio on http://127.0.0.1:5188..."
  cd "$SCRIPT_DIR"
  node tools/visual-editor/server.js --target http://127.0.0.1:5174 --port 5188 &
  STUDIO_PID=$!
  echo "[✓] Visual Studio started with PID $STUDIO_PID"
fi

echo ""
echo "==========================================================="
echo "  All services are live!"
echo "  Website:        http://127.0.0.1:5174"
echo "  Visual Studio:  http://127.0.0.1:5188"
echo "  Backend API:    http://127.0.0.1:8080"
echo "  Press Ctrl+C to stop all servers."
echo "==========================================================="

wait
