#!/bin/sh
# Entrypoint del contenedor php. Prepara el proyecto (dependencias, carpetas,
# permisos, symlinks) y espera a MySQL antes de levantar php-fpm.
# Los comandos ad-hoc (docker compose run --rm php php artisan ...) se saltan
# todo esto y se ejecutan directo.
set -eu

cd /var/www/html

log() { printf '[entrypoint] %s\n' "$*"; }

# Lee una variable del .env y le quita comillas y espacios/CR del final.
read_env() {
    sed -n "s/^$1=//p" .env | head -1 \
        | sed -e 's/^"//' -e "s/^'//" -e 's/[[:space:]]*$//' -e 's/"$//' -e "s/'$//"
}

if [ "${1:-}" != "php-fpm" ]; then
    exec "$@"
fi

if [ ! -f .env ]; then
    log "ERROR: falta el archivo .env"
    exit 1
fi

# Carpetas que Laravel espera y que no viajan en el repo.
mkdir -p \
    storage/app/public \
    storage/app/images/repository \
    storage/framework/cache/data \
    storage/framework/sessions \
    storage/framework/testing \
    storage/framework/views \
    storage/logs \
    bootstrap/cache

# Symlinks que el repo no trae (estan en .gitignore).
#   public/storage -> storage/app/public
#   public/cloud   -> storage/app/images/repository
[ -e public/storage ] || ln -s ../storage/app/public public/storage 2>/dev/null \
    || log "WARN: no se pudo crear public/storage"
[ -e public/cloud ] || ln -s ../storage/app/images/repository public/cloud 2>/dev/null \
    || log "WARN: no se pudo crear public/cloud"

# public/storage/images -> storage/app/images (lo pide el README del proyecto).
mkdir -p public/storage
[ -e public/storage/images ] || ln -s ../../storage/app/images public/storage/images 2>/dev/null || true

# Sin dev server de Vite, public/hot no debe existir: Laravel lo toma como
# "hay Vite escuchando" y la web se queda sin JS ni CSS.
rm -f public/hot

if [ ! -f vendor/autoload.php ]; then
    log "Instalando dependencias PHP (primera vez, puede tardar varios minutos)..."
    composer install --no-interaction --prefer-dist --no-progress --no-dev --optimize-autoloader
    chown -R www-data:www-data vendor 2>/dev/null || true
fi

# Caches que pudieran venir apuntando al hosting viejo.
for c in config:clear route:clear event:clear cache:clear view:clear; do
    php artisan "$c" --no-interaction >/dev/null 2>&1 || true
done

DB_HOST="$(read_env DB_HOST)"
DB_PORT="$(read_env DB_PORT)"
DB_HOST="${DB_HOST:-mysql}"
DB_PORT="${DB_PORT:-3306}"

log "Esperando MySQL en ${DB_HOST}:${DB_PORT}..."
i=0
until mysqladmin ping -h "$DB_HOST" -P "$DB_PORT" --silent >/dev/null 2>&1; do
    i=$((i + 1))
    if [ "$i" -ge 90 ]; then
        log "ERROR: MySQL no respondio en 180s"
        exit 1
    fi
    sleep 2
done

VERSION="$(php artisan --version 2>/dev/null || echo Laravel)"

# El chown va al final a proposito: cada "php artisan" de arriba corre como root
# y, al cargar routes/web.php, vuelve a escribir la cache de paginas
# (cached_pages_routes -> storage/framework/cache/data/11/...). Si esas carpetas
# quedan de root, php-fpm (www-data) ya no puede crear otras dentro y el
# formulario de contacto revienta con "file_put_contents(...): Failed to open stream".
chown -R www-data:www-data storage bootstrap/cache 2>/dev/null || true

log "Listo: ${VERSION}"
exec "$@"
