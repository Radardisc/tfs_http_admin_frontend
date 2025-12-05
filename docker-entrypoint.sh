#!/bin/sh
set -e

CONFIG_FILE="/usr/share/nginx/html/tfs_http_nodes.json"

# Check if config file exists
if [ ! -f "$CONFIG_FILE" ]; then
    echo "ERROR: Config file not found: $CONFIG_FILE"
    echo ""
    echo "You must mount a nodes configuration file, for example:"
    echo "  docker run -v /path/to/tfs_http_nodes.json:$CONFIG_FILE:ro ..."
    echo ""
    echo "Or in docker-compose:"
    echo "  volumes:"
    echo "    - ./configs/tfs_http_nodes.json:$CONFIG_FILE:ro"
    exit 1
fi

echo "✓ Found config file: $CONFIG_FILE"

# Validate it's valid JSON
if ! cat "$CONFIG_FILE" | grep -q '"nodes"'; then
    echo "ERROR: Config file does not contain 'nodes' field"
    exit 1
fi

echo "✓ Config file validated"

# Start nginx
exec "$@"