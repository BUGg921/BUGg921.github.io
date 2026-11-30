#!/usr/bin/env bash

set -euo pipefail

ARCHIVE="/tmp/bugg921-personalsite-dist.tar.gz"
RELEASE_ROOT="/var/www/personalsite/releases"
CURRENT_LINK="/var/www/personalsite/current"
RELEASE="${RELEASE_ROOT}/$(date +%Y%m%d%H%M%S)-bugg921"

if [[ ! -f "${ARCHIVE}" ]]; then
  echo "缺少前端发布包：${ARCHIVE}" >&2
  exit 1
fi

install -d "${RELEASE}"
tar -xzf "${ARCHIVE}" -C "${RELEASE}"
chown -R www-data:www-data "${RELEASE}"

if [[ -L "${CURRENT_LINK}" ]]; then
  ln -sfn "${RELEASE}" "${CURRENT_LINK}.next"
  mv -Tf "${CURRENT_LINK}.next" "${CURRENT_LINK}"
elif [[ -e "${CURRENT_LINK}" ]]; then
  mv "${CURRENT_LINK}" "${CURRENT_LINK}.backup.$(date +%Y%m%d%H%M%S)"
  ln -s "${RELEASE}" "${CURRENT_LINK}"
else
  ln -s "${RELEASE}" "${CURRENT_LINK}"
fi

nginx -t
systemctl reload nginx

printf 'DEPLOYED=%s\n' "${RELEASE}"
