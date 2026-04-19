#!/usr/bin/env bash
# Start the full Niveshya stack
# - Spring Boot blockchain oracle  (port 8080)
# - React / Vite frontend          (port 5173)

set -e

PROJECT_DIR="$(cd "$(dirname "$0")" && pwd)"

# Colors
GREEN='\033[0;32m'
CYAN='\033[0;36m'
RED='\033[0;31m'
NC='\033[0m'

log() { echo -e "${CYAN}[Niveshya]${NC} $*"; }
ok()  { echo -e "${GREEN}[OK]${NC} $*"; }
err() { echo -e "${RED}[ERR]${NC} $*"; }

# Cleanup on exit
cleanup() {
  log "Shutting down all services..."
  kill "$SPRING_PID" "$VITE_PID" 2>/dev/null || true
  wait "$SPRING_PID" "$VITE_PID" 2>/dev/null || true
  ok "All services stopped."
}
trap cleanup EXIT INT TERM

# Auto-detect Maven
if command -v mvn &>/dev/null; then
  MVN="mvn"
elif [ -f "$PROJECT_DIR/backend/mvnw" ]; then
  MVN="$PROJECT_DIR/backend/mvnw"
  chmod +x "$MVN"
else
  err "Maven not found. Run: sudo apt install maven"
  exit 1
fi

# 1. Kill any leftover processes from previous runs
if lsof -ti:8080 &>/dev/null; then
  log "Port 8080 in use — killing old process..."
  kill -9 $(lsof -ti:8080) 2>/dev/null || true
  sleep 1
  ok "Port 8080 cleared"
fi
if lsof -ti:5173 &>/dev/null; then
  kill -9 $(lsof -ti:5173) 2>/dev/null || true
fi

# 2. Spring Boot
log "Starting Spring Boot on :8080 ..."
cd "$PROJECT_DIR/backend"

# Load backend .env
if [ -f "$PROJECT_DIR/backend/.env" ]; then
  log "Loading backend .env..."
  set -a
  source "$PROJECT_DIR/backend/.env"
  set +a
  ok "Backend .env loaded"
else
  err "No backend/.env found! Create it with your secrets."
  exit 1
fi

"$MVN" spring-boot:run -q &
SPRING_PID=$!
ok "Spring Boot started (PID $SPRING_PID)"

# Wait until port 8080 is up (max 60s)
log "Waiting for Spring Boot to be ready..."
for i in $(seq 1 30); do
  if curl -sf http://localhost:8080/health > /dev/null 2>&1; then
    ok "Spring Boot is ready."
    break
  fi
  sleep 2
  if [ "$i" -eq 30 ]; then
    log "Spring Boot still starting — continuing anyway..."
  fi
done

# 2. React / Vite Frontend
log "Starting React frontend on :5173 ..."
cd "$PROJECT_DIR"

if [ ! -d node_modules ]; then
  log "node_modules not found — running npm install..."
  npm install
fi

npm run dev &
VITE_PID=$!
ok "Vite dev server started (PID $VITE_PID)"

# Summary
echo ""
echo -e "${GREEN}+==========================================+${NC}"
echo -e "${GREEN}|       Niveshya Stack is Running          |${NC}"
echo -e "${GREEN}+==========================================+${NC}"
echo -e "${GREEN}|  React Frontend : http://localhost:5173  |${NC}"
echo -e "${GREEN}|  Spring Oracle  : http://localhost:8080  |${NC}"
echo -e "${GREEN}+==========================================+${NC}"
echo -e "${GREEN}|  Press Ctrl+C to stop all services       |${NC}"
echo -e "${GREEN}+==========================================+${NC}"
echo ""

# Keep script alive
wait "$SPRING_PID" "$VITE_PID"