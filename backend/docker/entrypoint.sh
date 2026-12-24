#!/bin/sh
# Lần đầu chạy thì tự tạo APP_KEY rồi cất vào volume, để các container dùng chung
# và khởi động lại không làm mọi người bị đăng xuất.
set -e

if [ -z "$APP_KEY" ]; then
    key=/var/www/storage/app/key/app.key
    if [ ! -s "$key" ]; then
        php -r 'echo "APP_KEY=base64:".base64_encode(random_bytes(32)).PHP_EOL;' > "$key.tmp"
        mv "$key.tmp" "$key"
    fi
    # Ghi vào .env để cả lệnh "docker compose exec app php artisan ..." cũng thấy khoá.
    cat "$key" > /var/www/.env
fi

exec "$@"
