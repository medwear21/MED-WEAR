-- =====================================================
-- MEED WEAR — schema.sql
-- MySQL 8+ / utf8mb4
--
-- Mirrors the front-end data shapes exactly so admin.php
-- writes and api/*.php reads need no translation layer:
--   products        -> PRODUCTS_FALLBACK objects in script.js
--   wilayas         -> WILAYAS array in script.js
--   promo_codes     -> PROMO_CODES object in script.js
--   orders/order_items -> the payload built in initCheckout()
--   site_media      -> the hero image / other single, non-catalogue
--                      images flagged with data-media-key in index.html
-- =====================================================

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

-- ---------------------------------------------------
-- ADMIN USERS
-- ---------------------------------------------------
CREATE TABLE IF NOT EXISTS admin_users (
    id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    username      VARCHAR(60)  NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    created_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ---------------------------------------------------
-- PRODUCTS
-- `id` stays a short slug (not auto-increment) so it keeps
-- matching the existing "green" / "blue" ids used throughout
-- the cart/localStorage payloads and the static HTML/JS above.
-- ---------------------------------------------------
CREATE TABLE IF NOT EXISTS products (
    id           VARCHAR(40)     NOT NULL PRIMARY KEY,
    image_path   VARCHAR(255)    NOT NULL,
    tag          VARCHAR(40)     NOT NULL DEFAULT '',
    price        DECIMAL(10,2)   NOT NULL,
    name_fr      VARCHAR(150)    NOT NULL,
    name_ar      VARCHAR(150)    NOT NULL DEFAULT '',
    desc_fr      TEXT,
    desc_ar      TEXT,
    is_active    TINYINT(1)      NOT NULL DEFAULT 1,
    sort_order   INT              NOT NULL DEFAULT 0,
    created_at   DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at   DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP
                                  ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- One row per available size per product, so sizes can be
-- added/removed per product from the admin panel instead of
-- being a fixed list.
CREATE TABLE IF NOT EXISTS product_sizes (
    id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    product_id  VARCHAR(40)  NOT NULL,
    size        VARCHAR(10)  NOT NULL,
    sort_order  INT          NOT NULL DEFAULT 0,
    UNIQUE KEY uniq_product_size (product_id, size),
    CONSTRAINT fk_size_product FOREIGN KEY (product_id)
        REFERENCES products(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Extra photos beyond the single cover image (e.g. a gallery
-- inside the future product modal). Not wired into the current
-- front-end, but reserved so the admin panel can manage more
-- than one image per product without a schema change later.
CREATE TABLE IF NOT EXISTS product_images (
    id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    product_id  VARCHAR(40)   NOT NULL,
    image_path  VARCHAR(255)  NOT NULL,
    sort_order  INT           NOT NULL DEFAULT 0,
    CONSTRAINT fk_image_product FOREIGN KEY (product_id)
        REFERENCES products(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ---------------------------------------------------
-- SITE MEDIA (single, non-catalogue images: hero shot, etc.)
-- Keyed by the data-media-key attributes reserved in index.html.
-- ---------------------------------------------------
CREATE TABLE IF NOT EXISTS site_media (
    media_key   VARCHAR(60)   NOT NULL PRIMARY KEY,
    image_path  VARCHAR(255)  NOT NULL,
    updated_at  DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP
                               ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ---------------------------------------------------
-- WILAYAS (58 rows, one-time seed below — editable afterwards
-- from the admin panel instead of hardcoded in script.js)
-- ---------------------------------------------------
CREATE TABLE IF NOT EXISTS wilayas (
    id            TINYINT UNSIGNED NOT NULL PRIMARY KEY,
    name_fr       VARCHAR(60)  NOT NULL,
    name_ar       VARCHAR(60)  NOT NULL,
    delivery_fee  INT UNSIGNED NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ---------------------------------------------------
-- PROMO CODES
-- ---------------------------------------------------
CREATE TABLE IF NOT EXISTS promo_codes (
    code        VARCHAR(40)              NOT NULL PRIMARY KEY,
    type        ENUM('percent','fixed')  NOT NULL,
    value       DECIMAL(10,2)            NOT NULL,
    is_active   TINYINT(1)               NOT NULL DEFAULT 1,
    created_at  DATETIME                 NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ---------------------------------------------------
-- ORDERS  (one row per checkout submission)
-- Mirrors the object built before emailjs.send() in script.js.
-- ---------------------------------------------------
CREATE TABLE IF NOT EXISTS orders (
    id              INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    order_ref       VARCHAR(20)   NOT NULL UNIQUE, -- the "orderId" shown to the customer
    nom             VARCHAR(100)  NOT NULL,
    prenom          VARCHAR(100)  NOT NULL,
    telephone       VARCHAR(30)   NOT NULL,
    wilaya_id       TINYINT UNSIGNED NULL,
    commune         VARCHAR(100),
    adresse         VARCHAR(255),
    promo_code      VARCHAR(40)   NULL,
    subtotal        DECIMAL(10,2) NOT NULL,
    delivery_fee    DECIMAL(10,2) NOT NULL,
    bundle_discount DECIMAL(10,2) NOT NULL DEFAULT 0,
    discount        DECIMAL(10,2) NOT NULL DEFAULT 0,
    total           DECIMAL(10,2) NOT NULL,
    status          ENUM('new','confirmed','shipped','cancelled')
                                  NOT NULL DEFAULT 'new',
    created_at      DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_order_wilaya FOREIGN KEY (wilaya_id)
        REFERENCES wilayas(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS order_items (
    id           INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    order_id     INT UNSIGNED  NOT NULL,
    product_id   VARCHAR(40)   NOT NULL,
    size         VARCHAR(10)   NOT NULL,
    qty          INT UNSIGNED  NOT NULL,
    unit_price   DECIMAL(10,2) NOT NULL,
    logo_type    ENUM('default','custom') NOT NULL DEFAULT 'default',
    custom_text  VARCHAR(20)   NULL,
    CONSTRAINT fk_item_order FOREIGN KEY (order_id)
        REFERENCES orders(id) ON DELETE CASCADE,
    CONSTRAINT fk_item_product FOREIGN KEY (product_id)
        REFERENCES products(id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

SET FOREIGN_KEY_CHECKS = 1;

-- =====================================================
-- SEED DATA — matches PRODUCTS_FALLBACK / WILAYAS in script.js
-- so the site behaves identically the moment PHP is wired in.
-- =====================================================

INSERT INTO products (id, image_path, tag, price, name_fr, name_ar, desc_fr, desc_ar, sort_order) VALUES
('green', 'uploads/products/medwear-green.jpeg', 'tag-green', 4500.00,
 'Tenue de bloc Verte', 'بدلة العمليات الخضراء',
 'Coupe unisexe, tissu respirant anti-taches, poche poitrine renforcée. Pensée pour de longues heures de garde.',
 'قصة موحدة للجنسين، قماش قابل للتنفس ومقاوم للبقع، جيب صدر مقوى. مصممة لساعات العمل الطويلة.', 1),
('blue', 'uploads/products/medwear-blue.jpeg', 'tag-blue', 4500.00,
 'Tenue de bloc Bleue', 'بدلة العمليات الزرقاء',
 'Col en V ergonomique, mobilité totale, finitions qui tiennent la distance au lavage 90°.',
 'ياقة V مريحة، حرية حركة كاملة، تشطيبات تدوم مع الغسيل عند 90 درجة.', 2)
ON DUPLICATE KEY UPDATE id = id;

INSERT INTO product_sizes (product_id, size, sort_order) VALUES
('green','XS',1), ('green','S',2), ('green','M',3), ('green','L',4), ('green','XL',5),
('blue','XS',1),  ('blue','S',2),  ('blue','M',3),  ('blue','L',4),  ('blue','XL',5)
ON DUPLICATE KEY UPDATE size = size;

INSERT INTO site_media (media_key, image_path) VALUES
('hero_product', 'uploads/products/medwear-green.jpeg')
ON DUPLICATE KEY UPDATE media_key = media_key;

INSERT INTO promo_codes (code, type, value) VALUES
('MEDWEAR10', 'percent', 10),
('BIENVENUE', 'fixed', 500),
('BLOC500',   'fixed', 500)
ON DUPLICATE KEY UPDATE code = code;

INSERT INTO wilayas (id, name_fr, name_ar, delivery_fee) VALUES
(1,  'Adrar',              'أدرار',            1200),
(2,  'Chlef',               'الشلف',            500),
(3,  'Laghouat',            'الأغواط',          900),
(4,  'Oum El Bouaghi',      'أم البواقي',        700),
(5,  'Batna',               'باتنة',            700),
(6,  'Béjaïa',              'بجاية',            600),
(7,  'Biskra',              'بسكرة',            800),
(8,  'Béchar',              'بشار',             1200),
(9,  'Blida',               'البليدة',          400),
(10, 'Bouira',              'البويرة',          500),
(11, 'Tamanrasset',         'تمنراست',          1800),
(12, 'Tébessa',             'تبسة',             800),
(13, 'Tlemcen',             'تلمسان',           700),
(14, 'Tiaret',              'تيارت',            600),
(15, 'Tizi Ouzou',          'تيزي وزو',         500),
(16, 'Alger',               'الجزائر',          400),
(17, 'Djelfa',              'الجلفة',           600),
(18, 'Jijel',                'جيجل',             600),
(19, 'Sétif',                'سطيف',             600),
(20, 'Saïda',               'سعيدة',            700),
(21, 'Skikda',              'سكيكدة',           700),
(22, 'Sidi Bel Abbès',      'سيدي بلعباس',      700),
(23, 'Annaba',              'عنابة',            800),
(24, 'Guelma',              'قالمة',            800),
(25, 'Constantine',         'قسنطينة',          700),
(26, 'Médéa',               'المدية',           500),
(27, 'Mostaganem',          'مستغانم',          600),
(28, "M'Sila",              'المسيلة',          600),
(29, 'Mascara',             'معسكر',            600),
(30, 'Ouargla',             'ورقلة',            900),
(31, 'Oran',                'وهران',            700),
(32, 'El Bayadh',           'البيض',            800),
(33, 'Illizi',               'إليزي',            1800),
(34, 'Bordj Bou Arréridj',  'برج بوعريريج',      600),
(35, 'Boumerdès',           'بومرداس',          400),
(36, 'El Tarf',              'الطارف',           800),
(37, 'Tindouf',              'تندوف',            1800),
(38, 'Tissemsilt',          'تيسمسيلت',         700),
(39, 'El Oued',              'الوادي',           900),
(40, 'Khenchela',           'خنشلة',            800),
(41, 'Souk Ahras',          'سوق أهراس',        800),
(42, 'Tipaza',               'تيبازة',           400),
(43, 'Mila',                 'ميلة',             700),
(44, 'Aïn Defla',           'عين الدفلى',       500),
(45, 'Naâma',                'النعامة',          800),
(46, 'Aïn Témouchent',      'عين تموشنت',       700),
(47, 'Ghardaïa',            'غرداية',           900),
(48, 'Relizane',            'غليزان',           600),
(49, 'Timimoun',            'تيميمون',          1500),
(50, 'Bordj Badji Mokhtar', 'برج باجي مختار',   1800),
(51, 'Ouled Djellal',       'أولاد جلال',       900),
(52, 'Béni Abbès',          'بني عباس',         1500),
(53, 'In Salah',             'عين صالح',         1500),
(54, 'In Guezzam',           'عين قزام',         1800),
(55, 'Touggourt',           'تقرت',             900),
(56, 'Djanet',               'جانت',             1800),
(57, "El M'Ghair",          'المغير',           900),
(58, 'El Meniaa',           'المنيعة',          900)
ON DUPLICATE KEY UPDATE id = id;

-- Default admin login: username "admin", password "ChangeMe123!"
-- CHANGE THIS IMMEDIATELY after first deploy. The admin panel has
-- no "change password" UI yet — regenerate a hash with:
--   php -r 'echo password_hash("your-new-password", PASSWORD_DEFAULT);'
-- and UPDATE admin_users SET password_hash = '...' WHERE username = 'admin';
INSERT INTO admin_users (username, password_hash) VALUES
('admin', '$2y$10$kcMmDlMi1u4IfqpG5qSqvuBcTj9soqE33k7Q3M7ndXybGOBvzRGt6')
ON DUPLICATE KEY UPDATE username = username;
