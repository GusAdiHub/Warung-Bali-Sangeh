#!/usr/bin/env bash
# Jalankan dari akun operator. Konfigurasi koneksi mengikuti libpq.
set -euo pipefail
umask 077
: "${PGDATABASE:?Tentukan database sumber}" "${BACKUP_CERT:?Tentukan sertifikat backup}"
openssl_bin=${OPENSSL_BIN:-openssl}
bindir=$(pg_config --bindir)
archive=${2:?Tentukan path arsip}
case "${1:-}" in
  backup)
    # Publikasikan file lengkap saja. Hard link mencegah penimpaan nama yang sama.
    tmp=$(mktemp "${archive}.partial.XXXXXX")
    trap 'rm -- "$tmp"' EXIT
    "$bindir/pg_dump" -Fc --no-owner --no-acl --exclude-table-data=public.sessions |
      "$openssl_bin" cms -encrypt -binary -stream -aes-256-gcm -outform DER \
        -out "$tmp" "$BACKUP_CERT"
    ln "$tmp" "$archive"
    ;;
  restore)
    : "${BACKUP_KEY:?Tentukan kunci privat pemulihan}"
    target=${3:-}
    if [[ ! $target =~ ^wbs_restore_[a-z0-9_]{1,40}$ || $target == "$PGDATABASE" ]]; then
      echo "Gunakan nama baru wbs_restore_... yang terpisah dari sumber." >&2
      exit 2
    fi
    # Tunggu autentikasi selesai sebelum memberikan arsip kepada pg_restore.
    tmp=$(mktemp -d)
    trap 'rm -r -- "$tmp"' EXIT
    "$openssl_bin" cms -decrypt -binary -inform DER -in "$archive" \
      -recip "$BACKUP_CERT" -inkey "$BACKUP_KEY" -out "$tmp/db.dump"
    "$bindir/createdb" --template=template0 "$target"
    "$bindir/pg_restore" --single-transaction --no-owner --no-acl \
      --dbname="$target" "$tmp/db.dump"
    ;;
  *) echo "Gunakan backup ARSIP atau restore ARSIP DB_BARU." >&2; exit 2 ;;
esac
