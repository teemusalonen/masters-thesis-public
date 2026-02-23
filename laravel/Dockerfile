# Use PHP 8.2 FPM base image
FROM php:8.2-fpm

# Set working directory
WORKDIR /var/www

# Accept user and user id as build arguments
ARG user=appuser
ARG uid=1000

# Install dependencies for Laravel, MongoDB, and required tools
RUN apt-get update && apt-get install -y \
    git \
    curl \
    libpng-dev \
    libonig-dev \
    libxml2-dev \
    libzip-dev \
    zip \
    unzip \
    supervisor \
    autoconf \
    gcc \
    g++ \
    make \
    && apt-get clean && rm -rf /var/lib/apt/lists/*

# Install MongoDB PHP extension
RUN pecl install mongodb-1.20.0 && docker-php-ext-enable mongodb

# Increase PHP memory limit
RUN echo "memory_limit=2048M" > /usr/local/etc/php/conf.d/memory-limit.ini

# Install Composer (from the official Composer image)
COPY --from=composer:2.5.8 /usr/bin/composer /usr/bin/composer

# Add user with UID and configure home directory
RUN useradd -G www-data,root -u $uid -d /home/$user $user

# Set up the working directory and ensure proper permissions
RUN mkdir -p /home/$user/.composer && \
    chown -R $user:$user /home/$user && \
    chown -R $user:$user /var/www

# Copy the Laravel API project files into the container
COPY . /var/www

# Install PHP dependencies
RUN composer install --no-interaction --prefer-dist --optimize-autoloader --no-dev

# Run Laravel optimizations: config:cache, route:cache, view:cache
RUN php artisan config:cache && \
    php artisan route:cache && \
    php artisan view:cache && \
    php artisan optimize

# Ensure proper permissions for Laravel storage and cache
RUN chown -R www-data:www-data /var/www/storage /var/www/bootstrap/cache

# Expose PHP-FPM port
EXPOSE 9000

# Start PHP-FPM
CMD ["php-fpm"]
