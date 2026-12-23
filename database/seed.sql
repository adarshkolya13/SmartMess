-- =====================================================================
-- SmartMess — seed.sql
-- Generates realistic demo data:
--   100 students, 45 days of Breakfast/Lunch/Dinner history, 24 food
--   items, attendance, preparation, waste, feedback, suppliers and
--   purchases. Everything is produced by SQL loops so it can be
--   re-run to regenerate a fresh dataset (`CALL RunFullSeed();`).
-- Run AFTER schema.sql, views.sql, triggers.sql, procedures.sql.
-- =====================================================================

USE smartmess_db;

-- ---------------------------------------------------------------------
-- Static reference data
-- ---------------------------------------------------------------------
INSERT INTO food_items (item_name, category, unit) VALUES
    ('Steamed Rice', 'Grains', 'kg'),
    ('Jeera Rice', 'Grains', 'kg'),
    ('Veg Pulao', 'Grains', 'kg'),
    ('Curd Rice', 'Grains', 'kg'),
    ('Dal Tadka', 'Curry', 'kg'),
    ('Sambar', 'Curry', 'kg'),
    ('Rajma', 'Curry', 'kg'),
    ('Chole', 'Curry', 'kg'),
    ('Paneer Butter Masala', 'Protein', 'kg'),
    ('Egg Curry', 'Protein', 'kg'),
    ('Chicken Curry', 'Protein', 'kg'),
    ('Soya Chunks Curry', 'Protein', 'kg'),
    ('Mix Veg', 'Vegetable', 'kg'),
    ('Aloo Gobi', 'Vegetable', 'kg'),
    ('Bhindi Fry', 'Vegetable', 'kg'),
    ('Cabbage Poriyal', 'Vegetable', 'kg'),
    ('Chapati', 'Bread', 'kg'),
    ('Poori', 'Bread', 'kg'),
    ('Dosa', 'Bread', 'kg'),
    ('Idli', 'Bread', 'kg'),
    ('Salad', 'Side', 'kg'),
    ('Papad', 'Side', 'kg'),
    ('Curd', 'Side', 'kg'),
    ('Pickle', 'Side', 'kg'),
    ('Gulab Jamun', 'Dessert', 'kg'),
    ('Fruit Custard', 'Dessert', 'kg'),
    ('Tea', 'Beverage', 'kg'),
    ('Buttermilk', 'Beverage', 'kg');

INSERT INTO suppliers (supplier_name, contact_person, phone, email, address) VALUES
    ('Fresh Farm Produce Co.', 'Ramesh Iyer', NULL, 'ramesh@freshfarm.example', 'APMC Market, Bengaluru'),
    ('Sri Lakshmi Grains & Pulses', 'Lakshmi Devi', NULL, 'lakshmi@srigrains.example', 'KR Market, Bengaluru'),
    ('Dairy Direct Suppliers', 'Suresh Kumar', NULL, 'suresh@dairydirect.example', 'Yeshwantpur, Bengaluru'),
    ('Nandi Spices & Oils', 'Anitha Rao', NULL, 'anitha@nandispices.example', 'Chickpet, Bengaluru'),
    ('GreenLeaf Vegetable Traders', 'Manoj Gowda', NULL, 'manoj@greenleaf.example', 'Binny Mill Road, Bengaluru');

INSERT INTO admins (name, email, password_hash, role) VALUES
    ('Priya Sharma', 'priya.admin@smartmess.edu', 'disabled-demo-login', 'admin'),
    ('Arjun Mehta', 'arjun.admin@smartmess.edu', 'disabled-demo-login', 'admin');

-- ---------------------------------------------------------------------
-- Students (100, generated from first/last name pools)
-- ---------------------------------------------------------------------
DROP TEMPORARY TABLE IF EXISTS tmp_first_names;
CREATE TEMPORARY TABLE tmp_first_names (idx INT PRIMARY KEY, fname VARCHAR(50));
INSERT INTO tmp_first_names VALUES
 (0,'Aarav'),(1,'Vivaan'),(2,'Aditya'),(3,'Rohan'),(4,'Karthik'),
 (5,'Ananya'),(6,'Diya'),(7,'Ishita'),(8,'Meera'),(9,'Sneha'),
 (10,'Kabir'),(11,'Arjun'),(12,'Rahul'),(13,'Nikhil'),(14,'Varun'),
 (15,'Pooja'),(16,'Priya'),(17,'Kavya'),(18,'Riya'),(19,'Neha');

DROP TEMPORARY TABLE IF EXISTS tmp_last_names;
CREATE TEMPORARY TABLE tmp_last_names (idx INT PRIMARY KEY, lname VARCHAR(50));
INSERT INTO tmp_last_names VALUES
 (0,'Sharma'),(1,'Verma'),(2,'Iyer'),(3,'Gowda'),(4,'Reddy'),
 (5,'Nair'),(6,'Rao'),(7,'Patel'),(8,'Menon'),(9,'Kulkarni');

DROP TEMPORARY TABLE IF EXISTS tmp_departments;
CREATE TEMPORARY TABLE tmp_departments (idx INT PRIMARY KEY, dept VARCHAR(50));
INSERT INTO tmp_departments VALUES
 (0,'Computer Science'),(1,'Electronics'),(2,'Mechanical'),(3,'Civil'),
 (4,'Information Science'),(5,'Biotechnology');

DROP TEMPORARY TABLE IF EXISTS tmp_hostels;
CREATE TEMPORARY TABLE tmp_hostels (idx INT PRIMARY KEY, hostel VARCHAR(50));
INSERT INTO tmp_hostels VALUES (0,'Block A'),(1,'Block B'),(2,'Block C'),(3,'Day Scholar');

DELIMITER $$

DROP PROCEDURE IF EXISTS SeedStudents $$
CREATE PROCEDURE SeedStudents()
BEGIN
    DECLARE i INT DEFAULT 1;
    DECLARE v_fname VARCHAR(50);
    DECLARE v_lname VARCHAR(50);
    DECLARE v_dept VARCHAR(50);
    DECLARE v_year INT;
    DECLARE v_hostel VARCHAR(50);

    WHILE i <= 100 DO
        SELECT fname INTO v_fname FROM tmp_first_names ORDER BY RAND() LIMIT 1;
        SELECT lname INTO v_lname FROM tmp_last_names ORDER BY RAND() LIMIT 1;
        SELECT dept INTO v_dept FROM tmp_departments ORDER BY RAND() LIMIT 1;
        SELECT hostel INTO v_hostel FROM tmp_hostels ORDER BY RAND() LIMIT 1;
        SET v_year = 1 + FLOOR(RAND() * 4);

        INSERT INTO students (name, email, department, year, hostel)
        VALUES (
            CONCAT(v_fname, ' ', v_lname),
            CONCAT(LOWER(v_fname), '.', LOWER(v_lname), i, '@example.test'),
            v_dept,
            v_year,
            v_hostel
        );
        SET i = i + 1;
    END WHILE;
END $$

-- ---------------------------------------------------------------------
-- Meals + menu + preparation + waste + attendance + feedback
-- for the last N days
-- ---------------------------------------------------------------------
DROP PROCEDURE IF EXISTS SeedMealHistory $$
CREATE PROCEDURE SeedMealHistory(IN p_days INT)
BEGIN
    DECLARE d INT DEFAULT p_days - 1;
    DECLARE v_date DATE;
    DECLARE v_meal_type VARCHAR(20);
    DECLARE v_meal_id INT;
    DECLARE v_expected INT;
    DECLARE v_actual INT;
    DECLARE meal_cursor_done INT DEFAULT 0;
    DECLARE mt_idx INT;

    WHILE d >= 0 DO
        SET v_date = DATE_SUB(CURDATE(), INTERVAL d DAY);
        SET mt_idx = 0;

        WHILE mt_idx < 3 DO
            SET v_meal_type = ELT(mt_idx + 1, 'Breakfast', 'Lunch', 'Dinner');

            -- Base expected attendance varies by meal type and weekday
            SET v_expected = CASE v_meal_type
                WHEN 'Breakfast' THEN 250 + FLOOR(RAND() * 60)
                WHEN 'Lunch'     THEN 380 + FLOOR(RAND() * 80)
                ELSE 300 + FLOOR(RAND() * 70)
            END;
            -- Weekends see lower turnout
            IF DAYOFWEEK(v_date) IN (1, 7) THEN
                SET v_expected = ROUND(v_expected * 0.75);
            END IF;

            SET v_actual = GREATEST(0, v_expected + FLOOR(RAND() * 41) - 20);

            INSERT INTO meals (meal_date, meal_type, expected_students, actual_students, status)
            VALUES (v_date, v_meal_type, v_expected, v_actual, 'Completed');
            SET v_meal_id = LAST_INSERT_ID();

            -- --- Menu: pick a category-appropriate spread of 5 items ---
            INSERT INTO meal_menu (meal_id, food_item_id, planned_quantity, planned_portions)
            SELECT v_meal_id, food_item_id,
                   ROUND(v_actual * (CASE category WHEN 'Beverage' THEN 0.15 WHEN 'Bread' THEN 0.10 WHEN 'Grains' THEN 0.20 ELSE 0.08 END), 1) AS qty,
                   v_actual
            FROM food_items
            WHERE (v_meal_type = 'Breakfast' AND category IN ('Bread','Side','Beverage'))
               OR (v_meal_type = 'Lunch' AND category IN ('Grains','Curry','Protein','Vegetable','Side'))
               OR (v_meal_type = 'Dinner' AND category IN ('Grains','Curry','Vegetable','Bread','Side'))
            ORDER BY RAND()
            LIMIT 5;

            -- --- Preparation: usually close to plan, sometimes over/under ---
            INSERT INTO food_preparation (meal_id, food_item_id, quantity_prepared, portions_prepared, recorded_at)
            SELECT meal_id, food_item_id,
                   ROUND(planned_quantity * (0.92 + RAND() * 0.22), 1),
                   ROUND(planned_portions * (0.92 + RAND() * 0.22)), TIMESTAMP(v_date, '07:00:00')
            FROM meal_menu
            WHERE meal_id = v_meal_id;

            -- --- Waste: a category-weighted fraction of what was prepared ---
            INSERT INTO food_waste (meal_id, food_item_id, quantity_wasted, reason, recorded_at)
            SELECT fp.meal_id, fp.food_item_id,
                   ROUND(fp.quantity_prepared * (0.03 + RAND() * 0.15), 2),
                   ELT(1 + FLOOR(RAND() * 6), 'Overproduction','Low attendance','Poor preference','Serving waste','Quality issue','Other'),
                   TIMESTAMP(v_date, SEC_TO_TIME(FLOOR(RAND()*86400)))
            FROM food_preparation fp
            WHERE fp.meal_id = v_meal_id;

            -- --- Attendance: sample ~min(actual, 100) of the 100 seeded students ---
            INSERT IGNORE INTO attendance (student_id, meal_id, attendance_status, timestamp)
            SELECT student_id, v_meal_id,
                   IF(RAND() < 0.9, 'Attended', 'No-show'),
                   TIMESTAMP(v_date, SEC_TO_TIME(FLOOR(RAND()*86400)))
            FROM students
            ORDER BY RAND()
            LIMIT 100;

            -- --- Feedback: ~30% of attendees leave feedback on a random served item ---
            INSERT INTO feedback (student_id, meal_id, food_item_id, rating, comments, submitted_at)
            SELECT a.student_id, v_meal_id,
                   (SELECT food_item_id FROM meal_menu WHERE meal_id = v_meal_id ORDER BY RAND() LIMIT 1),
                   1 + FLOOR(RAND() * 5) + IF(RAND() < 0.6, 0, 0),
                   NULL,
                   TIMESTAMP(v_date, SEC_TO_TIME(FLOOR(RAND()*86400)))
            FROM attendance a
            WHERE a.meal_id = v_meal_id AND a.attendance_status = 'Attended' AND RAND() < 0.3;

            SET mt_idx = mt_idx + 1;
        END WHILE;

        SET d = d - 1;
    END WHILE;
END $$

-- ---------------------------------------------------------------------
-- Purchases across the same date range
-- ---------------------------------------------------------------------
DROP PROCEDURE IF EXISTS SeedPurchases $$
CREATE PROCEDURE SeedPurchases(IN p_days INT)
BEGIN
    DECLARE i INT DEFAULT 0;
    DECLARE v_supplier_id INT;
    DECLARE v_item VARCHAR(100);
    DECLARE v_qty DECIMAL(10,2);
    DECLARE v_cost DECIMAL(10,2);
    DECLARE v_date DATE;

    WHILE i < 60 DO
        SELECT supplier_id INTO v_supplier_id FROM suppliers ORDER BY RAND() LIMIT 1;
        SELECT item_name INTO v_item FROM food_items ORDER BY RAND() LIMIT 1;
        SET v_qty = ROUND(20 + RAND() * 180, 1);
        SET v_cost = ROUND(v_qty * (25 + RAND() * 60), 2);
        SET v_date = DATE_SUB(CURDATE(), INTERVAL FLOOR(RAND() * p_days) DAY);

        INSERT INTO purchases (supplier_id, item_name, quantity, unit, total_cost, purchase_date)
        VALUES (v_supplier_id, v_item, v_qty, 'kg', v_cost, v_date);

        SET i = i + 1;
    END WHILE;
END $$

-- ---------------------------------------------------------------------
-- A couple of hand-authored positive alerts, for UI variety
-- (the "high wastage" / "item wastage" alerts are auto-created by
-- trg_high_wastage_alert as food_waste rows are inserted above).
-- ---------------------------------------------------------------------
DROP PROCEDURE IF EXISTS SeedPositiveAlerts $$
CREATE PROCEDURE SeedPositiveAlerts()
BEGIN
    INSERT INTO alerts (meal_id, alert_type, message, severity, created_at)
    SELECT m.meal_id, 'improvement',
           CONCAT('Good job! Wastage stayed under target for ', m.meal_type, ' on ', m.meal_date),
           'success', TIMESTAMP(m.meal_date, '20:00:00')
    FROM meal_performance_view m
    WHERE m.wastage_percentage < 6 AND m.wastage_percentage > 0
    ORDER BY RAND()
    LIMIT 8;
END $$

-- ---------------------------------------------------------------------
-- Orchestrator
-- ---------------------------------------------------------------------
DROP PROCEDURE IF EXISTS RunFullSeed $$
CREATE PROCEDURE RunFullSeed()
BEGIN
    CALL SeedStudents();
    CALL SeedMealHistory(45);
    CALL SeedPurchases(45);
    CALL SeedPositiveAlerts();

    -- Forecast from earlier meals rather than copying observed attendance.
    SET @firstMeal=(SELECT MIN(meal_id) FROM meals WHERE meal_date=CURDATE());
    CALL GenerateMealRecommendation(@firstMeal);
    CALL GenerateMealRecommendation(@firstMeal+1);
    CALL GenerateMealRecommendation(@firstMeal+2);
END $$

DELIMITER ;

START TRANSACTION;
CALL RunFullSeed();
COMMIT;

-- Clean up temp helper procedures/tables — schema stays clean, data remains
DROP PROCEDURE IF EXISTS SeedStudents;
DROP PROCEDURE IF EXISTS SeedMealHistory;
DROP PROCEDURE IF EXISTS SeedPurchases;
DROP PROCEDURE IF EXISTS SeedPositiveAlerts;
DROP PROCEDURE IF EXISTS RunFullSeed;
DROP TEMPORARY TABLE IF EXISTS tmp_first_names;
DROP TEMPORARY TABLE IF EXISTS tmp_last_names;
DROP TEMPORARY TABLE IF EXISTS tmp_departments;
DROP TEMPORARY TABLE IF EXISTS tmp_hostels;

SELECT 'Seed complete' AS status,
       (SELECT COUNT(*) FROM students) AS students,
       (SELECT COUNT(*) FROM meals) AS meals,
       (SELECT COUNT(*) FROM food_preparation) AS prep_records,
       (SELECT COUNT(*) FROM food_waste) AS waste_records,
       (SELECT COUNT(*) FROM attendance) AS attendance_records,
       (SELECT COUNT(*) FROM alerts) AS alerts;
