-- 仅保存食客主动确认的单个价格，不保存菜单原图、身份、设备标识和忌口。
CREATE TABLE IF NOT EXISTS price_samples (
  id INTEGER PRIMARY KEY,
  city TEXT NOT NULL CHECK(length(city) BETWEEN 1 AND 24),
  restaurant TEXT NOT NULL CHECK(length(restaurant) BETWEEN 2 AND 50),
  dish TEXT NOT NULL CHECK(length(dish) BETWEEN 2 AND 48),
  portion TEXT NOT NULL CHECK(length(portion) BETWEEN 1 AND 20),
  price_fen INTEGER NOT NULL CHECK(price_fen BETWEEN 1 AND 9999999),
  reorder INTEGER CHECK(reorder IN (0,1)),
  day TEXT NOT NULL DEFAULT (date('now')),
  UNIQUE(city, dish, portion, restaurant, day)
) STRICT;

-- 总量和每日写入都留出余量，超过限制暂停采集，不影响点菜。
CREATE TABLE IF NOT EXISTS submit_limits (
  slot INTEGER PRIMARY KEY CHECK(slot=1),
  day TEXT NOT NULL,
  daily INTEGER NOT NULL,
  total INTEGER NOT NULL
) STRICT;
INSERT OR IGNORE INTO submit_limits VALUES(1,date('now'),0,0);
CREATE TRIGGER IF NOT EXISTS sample_guard BEFORE INSERT ON price_samples
WHEN EXISTS(SELECT 1 FROM submit_limits WHERE slot=1 AND (total>=200000 OR (day=date('now') AND daily>=5000)))
BEGIN
  SELECT RAISE(ABORT,'capacity');
END;
CREATE TRIGGER IF NOT EXISTS sample_count AFTER INSERT ON price_samples
BEGIN
  UPDATE submit_limits SET daily=CASE WHEN day=date('now') THEN daily+1 ELSE 1 END, day=date('now'), total=total+1 WHERE slot=1;
END;
