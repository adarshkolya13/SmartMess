-- =====================================================================
-- SmartMess — Smart Canteen Food Waste & Demand Management System
-- schema.sql
-- Core relational schema, normalized to 3NF.
-- =====================================================================

CREATE DATABASE smartmess_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE smartmess_db;

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 1;

-- ---------------------------------------------------------------------
-- students
-- ---------------------------------------------------------------------
CREATE TABLE students (
    student_id      INT AUTO_INCREMENT PRIMARY KEY,
    name            VARCHAR(100) NOT NULL,
    email           VARCHAR(150) NOT NULL UNIQUE,
    department      VARCHAR(100) NOT NULL,
    year            TINYINT NOT NULL CHECK (year BETWEEN 1 AND 5),
    hostel          VARCHAR(50),
    created_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- admins
-- ---------------------------------------------------------------------
CREATE TABLE admins (
    admin_id        INT AUTO_INCREMENT PRIMARY KEY,
    name            VARCHAR(100) NOT NULL,
    email           VARCHAR(150) NOT NULL UNIQUE,
    password_hash   VARCHAR(255) NOT NULL,
    role            VARCHAR(50) NOT NULL DEFAULT 'admin',
    created_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- meals  (one row per calendar meal slot: date + type)
-- ---------------------------------------------------------------------
CREATE TABLE meals (
    meal_id             INT AUTO_INCREMENT PRIMARY KEY,
    meal_date           DATE NOT NULL,
    meal_type           ENUM('Breakfast','Lunch','Dinner') NOT NULL,
    expected_students    INT NOT NULL DEFAULT 0 CHECK (expected_students >= 0),
    actual_students     INT NOT NULL DEFAULT 0 CHECK (actual_students >= 0),
    status              ENUM('Planned','Prepared','Served','Completed') NOT NULL DEFAULT 'Planned',
    created_at          TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uq_meal_date_type (meal_date, meal_type)
) ENGINE=InnoDB;

CREATE INDEX idx_meals_date ON meals (meal_date);

-- ---------------------------------------------------------------------
-- food_items  (master catalog — avoids repeating item names as text)
-- ---------------------------------------------------------------------
CREATE TABLE food_items (
    food_item_id    INT AUTO_INCREMENT PRIMARY KEY,
    item_name       VARCHAR(100) NOT NULL UNIQUE,
    category        VARCHAR(50) NOT NULL,
    unit            ENUM('kg','g','L','ml','portion') NOT NULL DEFAULT 'kg'
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- meal_menu  (bridge: which items are planned for which meal — 3NF)
-- ---------------------------------------------------------------------
CREATE TABLE meal_menu (
    meal_menu_id        INT AUTO_INCREMENT PRIMARY KEY,
    meal_id             INT NOT NULL,
    food_item_id        INT NOT NULL,
    planned_quantity    DECIMAL(8,2) NOT NULL CHECK (planned_quantity >= 0),
    planned_portions    INT NOT NULL CHECK (planned_portions >= 0),
    UNIQUE KEY uq_meal_food (meal_id, food_item_id),
    CONSTRAINT fk_menu_meal FOREIGN KEY (meal_id) REFERENCES meals(meal_id) ON DELETE CASCADE,
    CONSTRAINT fk_menu_item FOREIGN KEY (food_item_id) REFERENCES food_items(food_item_id) ON DELETE RESTRICT
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- attendance
-- ---------------------------------------------------------------------
CREATE TABLE attendance (
    attendance_id       INT AUTO_INCREMENT PRIMARY KEY,
    student_id          INT NOT NULL,
    meal_id             INT NOT NULL,
    attendance_status   ENUM('Confirmed','Attended','Cancelled','No-show') NOT NULL DEFAULT 'Confirmed',
    timestamp           TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uq_student_meal (student_id, meal_id),   -- prevents duplicate attendance at the DB level
    CONSTRAINT fk_att_student FOREIGN KEY (student_id) REFERENCES students(student_id) ON DELETE CASCADE,
    CONSTRAINT fk_att_meal FOREIGN KEY (meal_id) REFERENCES meals(meal_id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE INDEX idx_attendance_meal ON attendance (meal_id);

-- ---------------------------------------------------------------------
-- food_preparation
-- ---------------------------------------------------------------------
CREATE TABLE food_preparation (
    preparation_id      INT AUTO_INCREMENT PRIMARY KEY,
    meal_id             INT NOT NULL,
    food_item_id        INT NOT NULL,
    quantity_prepared   DECIMAL(8,2) NOT NULL CHECK (quantity_prepared >= 0),
    portions_prepared   INT NOT NULL CHECK (portions_prepared >= 0),
    recorded_at         TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uq_prep_meal_food (meal_id, food_item_id),
    CONSTRAINT fk_prep_meal FOREIGN KEY (meal_id) REFERENCES meals(meal_id) ON DELETE CASCADE,
    CONSTRAINT fk_prep_item FOREIGN KEY (food_item_id) REFERENCES food_items(food_item_id) ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE INDEX idx_prep_meal ON food_preparation (meal_id);

-- ---------------------------------------------------------------------
-- food_waste
-- ---------------------------------------------------------------------
CREATE TABLE food_waste (
    waste_id            INT AUTO_INCREMENT PRIMARY KEY,
    meal_id             INT NOT NULL,
    food_item_id        INT NOT NULL,
    quantity_wasted     DECIMAL(8,2) NOT NULL CHECK (quantity_wasted >= 0),
    reason              ENUM('Overproduction','Low attendance','Poor preference','Serving waste','Quality issue','Other') NOT NULL DEFAULT 'Other',
    recorded_at         TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_waste_meal FOREIGN KEY (meal_id) REFERENCES meals(meal_id) ON DELETE CASCADE,
    CONSTRAINT fk_waste_item FOREIGN KEY (food_item_id) REFERENCES food_items(food_item_id) ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE INDEX idx_waste_meal ON food_waste (meal_id);
CREATE INDEX idx_waste_item ON food_waste (food_item_id);
CREATE INDEX idx_waste_recorded ON food_waste (recorded_at);

-- ---------------------------------------------------------------------
-- feedback
-- ---------------------------------------------------------------------
CREATE TABLE feedback (
    feedback_id     INT AUTO_INCREMENT PRIMARY KEY,
    student_id      INT NOT NULL,
    meal_id         INT NOT NULL,
    food_item_id    INT NULL,
    rating          TINYINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
    comments        TEXT,
    submitted_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_fb_student FOREIGN KEY (student_id) REFERENCES students(student_id) ON DELETE CASCADE,
    CONSTRAINT fk_fb_meal FOREIGN KEY (meal_id) REFERENCES meals(meal_id) ON DELETE CASCADE,
    CONSTRAINT fk_fb_item FOREIGN KEY (food_item_id) REFERENCES food_items(food_item_id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE INDEX idx_feedback_item ON feedback (food_item_id);

-- ---------------------------------------------------------------------
-- suppliers
-- ---------------------------------------------------------------------
CREATE TABLE suppliers (
    supplier_id     INT AUTO_INCREMENT PRIMARY KEY,
    supplier_name   VARCHAR(150) NOT NULL,
    contact_person  VARCHAR(100),
    phone           VARCHAR(20),
    email           VARCHAR(150),
    address         VARCHAR(255)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- purchases
-- ---------------------------------------------------------------------
CREATE TABLE purchases (
    purchase_id     INT AUTO_INCREMENT PRIMARY KEY,
    supplier_id     INT NOT NULL,
    item_name       VARCHAR(100) NOT NULL,
    quantity        DECIMAL(10,2) NOT NULL CHECK (quantity >= 0),
    unit            VARCHAR(20) NOT NULL,
    total_cost      DECIMAL(10,2) NOT NULL CHECK (total_cost >= 0),
    purchase_date   DATE NOT NULL,
    CONSTRAINT fk_purchase_supplier FOREIGN KEY (supplier_id) REFERENCES suppliers(supplier_id) ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE INDEX idx_purchases_date ON purchases (purchase_date);
CREATE INDEX idx_purchases_supplier ON purchases (supplier_id);

-- ---------------------------------------------------------------------
-- predictions  (history is preserved — one row per generation, not per meal)
-- ---------------------------------------------------------------------
CREATE TABLE predictions (
    prediction_id           INT AUTO_INCREMENT PRIMARY KEY,
    meal_id                 INT NOT NULL,
    predicted_students      INT NOT NULL,
    recommended_portions    INT NOT NULL,
    expected_waste          DECIMAL(8,2) NOT NULL,
    confidence_score        DECIMAL(5,2) NOT NULL CHECK (confidence_score BETWEEN 0 AND 100),
    generated_at            TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_pred_meal FOREIGN KEY (meal_id) REFERENCES meals(meal_id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE INDEX idx_predictions_meal ON predictions (meal_id);

-- ---------------------------------------------------------------------
-- alerts
-- ---------------------------------------------------------------------
CREATE TABLE alerts (
    alert_id        INT AUTO_INCREMENT PRIMARY KEY,
    meal_id         INT NULL,
    alert_type      VARCHAR(50) NOT NULL,
    message         VARCHAR(255) NOT NULL,
    severity        ENUM('info','success','warning','critical') NOT NULL DEFAULT 'info',
    is_read         BOOLEAN NOT NULL DEFAULT FALSE,
    created_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_alert_meal FOREIGN KEY (meal_id) REFERENCES meals(meal_id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE INDEX idx_alerts_created ON alerts (created_at);
CREATE INDEX idx_alerts_read ON alerts (is_read);

-- ---------------------------------------------------------------------
-- alert_config (lets the threshold trigger stay configurable, not magic-numbered)
-- ---------------------------------------------------------------------
CREATE TABLE alert_config (
    config_key      VARCHAR(50) PRIMARY KEY,
    config_value    DECIMAL(8,2) NOT NULL,
    description     VARCHAR(255)
) ENGINE=InnoDB;

INSERT INTO alert_config (config_key, config_value, description) VALUES
    ('high_wastage_pct_threshold', 15.00, 'Wastage % of a meal above which a high-wastage alert fires'),
    ('item_wastage_kg_threshold', 3.00, 'Single-item waste in kg above which an item-level alert fires');
