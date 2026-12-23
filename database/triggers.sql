-- =====================================================================
-- SmartMess — triggers.sql
-- =====================================================================

USE smartmess_db;

DELIMITER $$

-- ---------------------------------------------------------------------
-- trg_attendance_no_duplicate
-- The UNIQUE(student_id, meal_id) constraint already blocks duplicates
-- at the storage layer; this trigger gives the application a clear,
-- named error message instead of a generic duplicate-key error.
-- ---------------------------------------------------------------------
DROP TRIGGER IF EXISTS trg_attendance_no_duplicate $$
CREATE TRIGGER trg_attendance_no_duplicate
BEFORE INSERT ON attendance
FOR EACH ROW
BEGIN
    DECLARE existing_count INT;

    SELECT COUNT(*) INTO existing_count
    FROM attendance
    WHERE student_id = NEW.student_id
      AND meal_id = NEW.meal_id;

    IF existing_count > 0 THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Duplicate attendance: this student already has an attendance record for this meal.';
    END IF;
END $$

-- ---------------------------------------------------------------------
-- trg_high_wastage_alert
-- After a waste record is inserted, recompute that meal's wastage %
-- against what was actually prepared. If it crosses the configured
-- threshold, auto-create a 'critical' alert (once per meal, not once
-- per row — checked via a guard query).
-- ---------------------------------------------------------------------
DROP TRIGGER IF EXISTS trg_high_wastage_alert $$
CREATE TRIGGER trg_high_wastage_alert
AFTER INSERT ON food_waste
FOR EACH ROW
BEGIN
    DECLARE v_prepared_kg   DECIMAL(10,2);
    DECLARE v_wasted_kg     DECIMAL(10,2);
    DECLARE v_wastage_pct   DECIMAL(6,2);
    DECLARE v_threshold     DECIMAL(8,2);
    DECLARE v_meal_type     VARCHAR(20);
    DECLARE v_already_alerted INT;
    DECLARE v_item_name     VARCHAR(100);
    DECLARE v_item_threshold DECIMAL(8,2);

    SELECT config_value INTO v_threshold FROM alert_config WHERE config_key = 'high_wastage_pct_threshold';
    SELECT config_value INTO v_item_threshold FROM alert_config WHERE config_key = 'item_wastage_kg_threshold';

    SELECT COALESCE(SUM(quantity_prepared), 0) INTO v_prepared_kg
    FROM food_preparation WHERE meal_id = NEW.meal_id;

    SELECT COALESCE(SUM(quantity_wasted), 0) INTO v_wasted_kg
    FROM food_waste WHERE meal_id = NEW.meal_id;

    SET v_wastage_pct = CASE WHEN v_prepared_kg = 0 THEN 0 ELSE (v_wasted_kg / v_prepared_kg) * 100 END;

    SELECT meal_type INTO v_meal_type FROM meals WHERE meal_id = NEW.meal_id;

    -- Meal-level high-wastage alert (fire once per meal per day)
    IF v_wastage_pct > v_threshold THEN
        SELECT COUNT(*) INTO v_already_alerted
        FROM alerts
        WHERE meal_id = NEW.meal_id
          AND alert_type = 'high_wastage'
          AND DATE(created_at) = CURDATE();

        IF v_already_alerted = 0 THEN
            INSERT INTO alerts (meal_id, alert_type, message, severity)
            VALUES (
                NEW.meal_id,
                'high_wastage',
                CONCAT('High wastage detected in ', v_meal_type, ' — ', v_wasted_kg, ' kg (', v_wastage_pct, '%)'),
                'critical'
            );
        END IF;
    END IF;

    -- Item-level unusual-wastage alert
    IF NEW.quantity_wasted > v_item_threshold THEN
        SELECT item_name INTO v_item_name FROM food_items WHERE food_item_id = NEW.food_item_id;

        INSERT INTO alerts (meal_id, alert_type, message, severity)
        VALUES (
            NEW.meal_id,
            'item_wastage',
            CONCAT(v_item_name, ' wastage unusually high — ', NEW.quantity_wasted, ' kg'),
            'warning'
        );
    END IF;
END $$

DELIMITER ;
