FROM nginx:latest

COPY nginx.conf /etc/nginx/nginx.conf
COPY sites-available /etc/nginx/sites-available

COPY symlink-sites.sh /etc/nginx/symlink-sites.sh
RUN chmod +x /etc/nginx/symlink-sites.sh

CMD ["/bin/sh", "-c", "/etc/nginx/symlink-sites.sh && nginx -g 'daemon off;'"]