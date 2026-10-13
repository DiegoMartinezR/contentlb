# Despliegue con Docker

Stack: nginx (alpine) + PHP 8.2 FPM + MySQL 8 + un scheduler, todo detras del
nginx del host que termina el TLS.

```
internet -> nginx del host (443)  ->  127.0.0.1:8120  ->  larbis-nginx -> php:9000
```

## Puesta en marcha

```bash
cp .env.docker.example .env
# editar .env: DB_PASSWORD, DB_ROOT_PASSWORD y variables necesarias

docker compose up -d --build
docker compose exec php php artisan key:generate --force
```

El primer arranque corre `composer install` dentro del contenedor (varios
minutos). El healthcheck de php tiene `start_period: 10m` justamente por eso, y
nginx no levanta hasta que php-fpm responde, asi que no hay ventana de 502.

## Base de datos

Desde cero:

```bash
docker compose exec php php artisan migrate --force
docker compose exec php php artisan db:seed --force
```

Restaurando un dump:

```bash
{ echo 'SET FOREIGN_KEY_CHECKS=0;'; cat dump.sql; echo 'SET FOREIGN_KEY_CHECKS=1;'; } \
  | docker exec -i larbis-mysql mysql -uroot -p"$DB_ROOT_PASSWORD" larbis_db
```

## Operacion

```bash
docker compose logs -f php          # bootstrap del entrypoint y errores de fpm
docker compose restart php          # despues de tocar codigo PHP
docker compose down                 # baja el stack; el volumen dbdata queda
docker compose exec -u www-data php php artisan <lo que sea>
```

Los `artisan` van siempre con `-u www-data`. Como root dejan carpetas de root
en `storage/framework/cache` y php-fpm ya no puede escribir ahi (el formulario
de contacto falla con `file_put_contents(...): Failed to open stream`). Si pasa:

```bash
docker compose exec php chown -R www-data:www-data storage bootstrap/cache
```

Actualizar el codigo:

```bash
git pull && docker compose restart php
```

No se corre `config:cache` ni `route:cache`: hay rutas con closure
(`routes/web.php`) que Laravel no puede serializar, y el entrypoint limpia las
caches en cada arranque a proposito.

## storage/app/pages.json (ojo con esto)

Las rutas publicas del sitio NO salen de la base: salen de `storage/app/pages.json`,
que `routes/web.php` lee y cachea 24h en `cached_pages_routes`. Ese archivo esta en
`.gitignore`, asi que un clone limpio arranca sin el.

Sin ese archivo la home cae en `Route::get('/', fn() => view('coming-soon'))` y el
sitio muestra "Proximamente". Con el archivo puesto, la entrada de `path: "/"` se
registra despues y pisa esa ruta.

Al desplegar de cero hay que copiarlo a mano y limpiar la cache:

```bash
# copiar pages.json a storage/app/
chown www-data:www-data storage/app/pages.json
docker compose exec php php artisan cache:clear
```

Lo mismo vale para `storage/app/images/` (la libreria de medios, ~200 MB): tampoco
va en git y hay que subirla aparte.

## Vhost del host

El host termina el TLS con Nginx y hace proxy a `127.0.0.1:8120`.
El certificado se saca una sola vez, con el DNS ya apuntando al servidor:

```bash
certbot --nginx -d tudominio.com
```
