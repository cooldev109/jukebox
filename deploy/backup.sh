#!/bin/bash
# PostgreSQL daily backup script
# Add to crontab: 0 3 * * * /app/jukebox/deploy/backup.sh

BACKUP_DIR="/backups/jukebox"
DB_NAME="jukebox"
DB_USER="jukebox"
DATE=$(date +%Y%m%d_%H%M%S)

mkdir -p "$BACKUP_DIR"

# Create backup
pg_dump -U "$DB_USER" "$DB_NAME" | gzip > "$BACKUP_DIR/jukebox_${DATE}.sql.gz"

# Keep last 30 days
find "$BACKUP_DIR" -name "jukebox_*.sql.gz" -mtime +30 -delete

echo "Backup completed: jukebox_${DATE}.sql.gz"
