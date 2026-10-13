# Imagen PHP-FPM para Larbis (Laravel 10 sobre PHP 8.2).
FROM php:8.2-fpm-bookworm

ENV COMPOSER_ALLOW_SUPERUSER=1 \
    COMPOSER_MEMORY_LIMIT=-1 \
    COMPOSER_HOME=/composer \
    TZ=America/Lima

# pdo_mysql (BD), gd con webp/jpeg (imagenes), zip (excel), intl/bcmath/exif,
# pcntl/sockets (colas), opcache. default-mysql-client sirve para restaurar dumps
# y para esperar a que la base levante.
RUN apt-get update && apt-get install -y --no-install-recommends \
        git unzip curl ca-certificates locales default-mysql-client \
        libpng-dev libjpeg62-turbo-dev libwebp-dev libfreetype6-dev \
        libzip-dev libicu-dev libxml2-dev \
    && sed -i -E 's/^# *(es_ES|es_PE)\.UTF-8 UTF-8/\1.UTF-8 UTF-8/' /etc/locale.gen \
    && locale-gen \
    && docker-php-ext-configure gd --with-freetype --with-jpeg --with-webp \
    && docker-php-ext-install -j"$(nproc)" bcmath exif gd intl opcache pcntl pdo_mysql sockets zip \
    && rm -rf /var/lib/apt/lists/*

COPY --from=composer:2 /usr/bin/composer /usr/bin/composer

# Composer >= 2.10 se niega a resolver paquetes con advisories de seguridad y eso
# bloquea Laravel 10 (EOL). Solo se desactiva el bloqueo; composer audit sigue avisando.
RUN mkdir -p "$COMPOSER_HOME" \
    && printf '{"config":{"policy":{"advisories":{"block":false}}}}\n' > "$COMPOSER_HOME/config.json"

COPY php.ini /usr/local/etc/php/conf.d/zz-app.ini
COPY entrypoint.sh /usr/local/bin/entrypoint.sh
RUN sed -i 's/\r$//' /usr/local/bin/entrypoint.sh && chmod +x /usr/local/bin/entrypoint.sh

WORKDIR /var/www/html

ENTRYPOINT ["entrypoint.sh"]
CMD ["php-fpm"]
