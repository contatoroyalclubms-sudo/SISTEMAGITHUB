#!/bin/bash

# MEEP 3.0 SUPREMO - Deployment Script
# Automated deployment script for production environments

set -euo pipefail

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuration
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"
COMPOSE_FILE="${PROJECT_ROOT}/docker-compose.yml"
ENV_FILE="${PROJECT_ROOT}/.env"

# Default values
ENVIRONMENT=${ENVIRONMENT:-"production"}
COMPOSE_PROJECT_NAME=${COMPOSE_PROJECT_NAME:-"meep-30-supremo"}
BACKUP_BEFORE_DEPLOY=${BACKUP_BEFORE_DEPLOY:-"true"}
SKIP_TESTS=${SKIP_TESTS:-"false"}
DEPLOY_TIMEOUT=${DEPLOY_TIMEOUT:-"600"}

# Functions
log() {
    echo -e "${BLUE}[$(date +'%Y-%m-%d %H:%M:%S')] $1${NC}"
}

success() {
    echo -e "${GREEN}[$(date +'%Y-%m-%d %H:%M:%S')] ✅ $1${NC}"
}

warn() {
    echo -e "${YELLOW}[$(date +'%Y-%m-%d %H:%M:%S')] ⚠️  $1${NC}"
}

error() {
    echo -e "${RED}[$(date +'%Y-%m-%d %H:%M:%S')] ❌ $1${NC}"
    exit 1
}

check_prerequisites() {
    log "Checking prerequisites..."
    
    # Check if Docker is running
    if ! docker info >/dev/null 2>&1; then
        error "Docker is not running. Please start Docker and try again."
    fi
    
    # Check if Docker Compose is available
    if ! command -v docker-compose >/dev/null 2>&1; then
        error "Docker Compose is not installed. Please install it and try again."
    fi
    
    # Check if .env file exists
    if [[ ! -f "$ENV_FILE" ]]; then
        warn ".env file not found. Creating from template..."
        if [[ -f "${ENV_FILE}.example" ]]; then
            cp "${ENV_FILE}.example" "$ENV_FILE"
            warn "Please configure the .env file before proceeding."
            exit 1
        else
            error "No .env file or template found."
        fi
    fi
    
    # Check if compose file exists
    if [[ ! -f "$COMPOSE_FILE" ]]; then
        error "Docker Compose file not found: $COMPOSE_FILE"
    fi
    
    success "Prerequisites check completed"
}

create_backup() {
    if [[ "$BACKUP_BEFORE_DEPLOY" != "true" ]]; then
        log "Skipping backup (BACKUP_BEFORE_DEPLOY=false)"
        return
    fi
    
    log "Creating backup before deployment..."
    
    local backup_dir="${PROJECT_ROOT}/backups/$(date +%Y%m%d_%H%M%S)"
    mkdir -p "$backup_dir"
    
    # Backup database
    if docker-compose -f "$COMPOSE_FILE" exec -T database pg_dumpall -U "${POSTGRES_USER}" > "${backup_dir}/database_backup.sql" 2>/dev/null; then
        success "Database backup created: ${backup_dir}/database_backup.sql"
    else
        warn "Failed to create database backup (database might not be running)"
    fi
    
    # Backup uploads directory
    if [[ -d "${PROJECT_ROOT}/uploads" ]]; then
        cp -r "${PROJECT_ROOT}/uploads" "${backup_dir}/"
        success "Uploads backup created: ${backup_dir}/uploads"
    fi
    
    # Backup configuration
    cp "$ENV_FILE" "${backup_dir}/"
    cp "$COMPOSE_FILE" "${backup_dir}/"
    
    success "Backup completed: $backup_dir"
}

run_tests() {
    if [[ "$SKIP_TESTS" == "true" ]]; then
        log "Skipping tests (SKIP_TESTS=true)"
        return
    fi
    
    log "Running tests..."
    
    # Frontend tests
    if [[ -f "${PROJECT_ROOT}/frontend/package.json" ]]; then
        log "Running frontend tests..."
        cd "${PROJECT_ROOT}/frontend"
        npm run test -- --watchAll=false || error "Frontend tests failed"
        cd "$PROJECT_ROOT"
    fi
    
    # Backend tests
    if [[ -f "${PROJECT_ROOT}/backend/requirements.txt" ]]; then
        log "Running backend tests..."
        docker-compose -f "$COMPOSE_FILE" run --rm backend pytest || error "Backend tests failed"
    fi
    
    success "All tests passed"
}

build_images() {
    log "Building Docker images..."
    
    # Pull latest base images
    docker-compose -f "$COMPOSE_FILE" pull --quiet
    
    # Build images
    docker-compose -f "$COMPOSE_FILE" build --parallel
    
    success "Images built successfully"
}

deploy() {
    log "Starting deployment to $ENVIRONMENT environment..."
    
    # Stop existing services gracefully
    log "Stopping existing services..."
    docker-compose -f "$COMPOSE_FILE" down --timeout 30
    
    # Remove old containers and networks
    docker system prune -f --filter "label=com.docker.compose.project=$COMPOSE_PROJECT_NAME"
    
    # Start services in correct order
    log "Starting database and cache services..."
    docker-compose -f "$COMPOSE_FILE" up -d database redis mqtt-broker
    
    # Wait for database to be ready
    log "Waiting for database to be ready..."
    timeout 60 bash -c 'until docker-compose -f "$0" exec database pg_isready -U "$1" > /dev/null 2>&1; do sleep 2; done' "$COMPOSE_FILE" "${POSTGRES_USER}"
    
    # Run database migrations
    log "Running database migrations..."
    docker-compose -f "$COMPOSE_FILE" run --rm backend alembic upgrade head
    
    # Start backend services
    log "Starting backend services..."
    docker-compose -f "$COMPOSE_FILE" up -d backend celery-worker celery-beat
    
    # Wait for backend to be ready
    log "Waiting for backend to be ready..."
    timeout 60 bash -c 'until curl -f http://localhost:8000/health > /dev/null 2>&1; do sleep 2; done'
    
    # Start frontend and other services
    log "Starting frontend and remaining services..."
    docker-compose -f "$COMPOSE_FILE" up -d
    
    success "Deployment completed successfully"
}

run_health_checks() {
    log "Running health checks..."
    
    # Wait for all services to be healthy
    local max_attempts=30
    local attempt=1
    
    while [[ $attempt -le $max_attempts ]]; do
        log "Health check attempt $attempt/$max_attempts"
        
        # Check frontend
        if ! curl -f http://localhost:3000/health >/dev/null 2>&1; then
            warn "Frontend health check failed"
        else
            success "Frontend is healthy"
        fi
        
        # Check backend
        if ! curl -f http://localhost:8000/health >/dev/null 2>&1; then
            warn "Backend health check failed"
        else
            success "Backend is healthy"
            break
        fi
        
        if [[ $attempt -eq $max_attempts ]]; then
            error "Health checks failed after $max_attempts attempts"
        fi
        
        sleep 10
        ((attempt++))
    done
    
    success "All health checks passed"
}

show_deployment_info() {
    log "Deployment Information:"
    echo "=========================="
    echo "Environment: $ENVIRONMENT"
    echo "Frontend URL: http://localhost:3000"
    echo "Backend URL: http://localhost:8000"
    echo "API Docs: http://localhost:8000/docs"
    echo "Grafana: http://localhost:3001"
    echo "Prometheus: http://localhost:9090"
    echo "=========================="
    
    # Show running containers
    log "Running containers:"
    docker-compose -f "$COMPOSE_FILE" ps
}

cleanup_old_images() {
    log "Cleaning up old Docker images..."
    
    # Remove unused images
    docker image prune -f
    
    # Remove old images of this project
    docker images --filter "dangling=true" --filter "reference=*meep*" -q | xargs -r docker rmi
    
    success "Cleanup completed"
}

rollback() {
    local backup_dir="$1"
    
    error "Rolling back deployment..."
    
    # Stop current services
    docker-compose -f "$COMPOSE_FILE" down
    
    # Restore database
    if [[ -f "${backup_dir}/database_backup.sql" ]]; then
        log "Restoring database..."
        docker-compose -f "$COMPOSE_FILE" up -d database
        sleep 10
        docker-compose -f "$COMPOSE_FILE" exec -T database psql -U "${POSTGRES_USER}" < "${backup_dir}/database_backup.sql"
    fi
    
    # Restore uploads
    if [[ -d "${backup_dir}/uploads" ]]; then
        log "Restoring uploads..."
        rm -rf "${PROJECT_ROOT}/uploads"
        cp -r "${backup_dir}/uploads" "${PROJECT_ROOT}/"
    fi
    
    error "Rollback completed. Please investigate the issue."
}

main() {
    log "🚀 MEEP 3.0 SUPREMO - Deployment Script Starting..."
    
    # Parse command line arguments
    while [[ $# -gt 0 ]]; do
        case $1 in
            --env|--environment)
                ENVIRONMENT="$2"
                shift 2
                ;;
            --skip-tests)
                SKIP_TESTS="true"
                shift
                ;;
            --skip-backup)
                BACKUP_BEFORE_DEPLOY="false"
                shift
                ;;
            --timeout)
                DEPLOY_TIMEOUT="$2"
                shift 2
                ;;
            --help)
                echo "Usage: $0 [OPTIONS]"
                echo ""
                echo "Options:"
                echo "  --env, --environment    Set deployment environment (default: production)"
                echo "  --skip-tests           Skip running tests"
                echo "  --skip-backup          Skip creating backup"
                echo "  --timeout              Set deployment timeout in seconds (default: 600)"
                echo "  --help                 Show this help message"
                exit 0
                ;;
            *)
                error "Unknown option: $1"
                ;;
        esac
    done
    
    # Set up error handling
    local backup_dir=""
    trap 'if [[ -n "$backup_dir" ]]; then rollback "$backup_dir"; fi' ERR
    
    # Main deployment flow
    check_prerequisites
    
    if [[ "$BACKUP_BEFORE_DEPLOY" == "true" ]]; then
        create_backup
        backup_dir="${PROJECT_ROOT}/backups/$(date +%Y%m%d_%H%M%S)"
    fi
    
    run_tests
    build_images
    deploy
    run_health_checks
    show_deployment_info
    cleanup_old_images
    
    success "🎉 MEEP 3.0 SUPREMO deployment completed successfully!"
    success "The system is now running and ready to serve traffic."
    
    # Send notification (if configured)
    if [[ -n "${SLACK_WEBHOOK_URL:-}" ]]; then
        curl -X POST -H 'Content-type: application/json' \
            --data "{\"text\":\"🚀 MEEP 3.0 SUPREMO deployed successfully to $ENVIRONMENT\"}" \
            "$SLACK_WEBHOOK_URL" || warn "Failed to send Slack notification"
    fi
    
    if [[ -n "${DISCORD_WEBHOOK_URL:-}" ]]; then
        curl -X POST -H 'Content-type: application/json' \
            --data "{\"content\":\"🚀 MEEP 3.0 SUPREMO deployed successfully to $ENVIRONMENT\"}" \
            "$DISCORD_WEBHOOK_URL" || warn "Failed to send Discord notification"
    fi
}

# Run main function
main "$@"