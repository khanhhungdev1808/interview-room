FROM composer:2 AS vendor
WORKDIR /app
COPY composer.json composer.lock ./
RUN composer install --no-dev --no-scripts --no-autoloader --prefer-dist --no-interaction
COPY . .
RUN composer dump-autoload --no-dev --optimize --no-scripts

FROM php:8.3-fpm-alpine
# pcntl để queue worker ngắt được job chạy quá thời gian, opcache để khỏi biên dịch lại code mỗi request
RUN docker-php-ext-install pdo_mysql pcntl opcache
WORKDIR /var/www
COPY --from=vendor /app .
# Máy Windows có thể đổi cách xuống dòng của file .sh, làm Linux không chạy được
RUN sed -i 's/\r$//' docker/entrypoint.sh && chmod +x docker/entrypoint.sh \
    && php artisan package:discover \
    && mkdir -p storage/app/key && touch .env \
    && chown -R www-data:www-data storage bootstrap/cache .env
USER www-data
ENTRYPOINT ["/var/www/docker/entrypoint.sh"]
CMD ["php-fpm"]
