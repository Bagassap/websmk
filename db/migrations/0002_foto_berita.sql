-- Foto tambahan untuk berita (selain gambar utama), ditampilkan sebagai galeri di halaman berita.
CREATE TABLE content_photos (
  content_id INTEGER NOT NULL REFERENCES contents(id) ON DELETE CASCADE,
  media_id INTEGER NOT NULL REFERENCES media(id) ON DELETE CASCADE,
  position INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (content_id, media_id)
);
CREATE INDEX content_photos_order_idx ON content_photos (content_id, position);
