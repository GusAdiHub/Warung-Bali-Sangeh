-- Bandingkan hasil sumber saat penulisan dihentikan dengan database pemulihan.
SELECT version_num FROM alembic_version;
SELECT
  (SELECT count(*) FROM orders) AS pesanan,
  (SELECT count(*) FROM order_items) AS item,
  (SELECT count(*) FROM payments) AS pembayaran,
  (SELECT count(*) FROM audit_events) AS audit,
  (SELECT count(*) FROM media) AS media,
  (SELECT count(*) FROM menu_items WHERE media_id IS NOT NULL) AS foto_menu;
SELECT
  (SELECT count(*) FROM payments p LEFT JOIN orders o ON o.id=p.order_id
    WHERE o.id IS NULL) AS pembayaran_yatim,
  (SELECT count(*) FROM audit_events a LEFT JOIN orders o ON o.id=a.order_id
    WHERE a.order_id IS NOT NULL AND o.id IS NULL) AS audit_yatim,
  (SELECT count(*) FROM media WHERE image_data IS NULL OR octet_length(image_data)<>size_bytes) AS media_rusak;
SELECT id, encode(sha256(image_data),'hex') AS sha256 FROM media ORDER BY id;
