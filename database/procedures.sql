-- =====================================================================
-- SmartMess — procedures.sql
-- =====================================================================

USE smartmess_db;

DELIMITER $$

-- ---------------------------------------------------------------------
-- GetDailyMessSummary(p_date)
-- Returns attendance, food prepared, food wasted, wastage % for a date.
-- ---------------------------------------------------------------------
DROP PROCEDURE IF EXISTS GetDailyMessSummary $$
CREATE PROCEDURE GetDailyMessSummary(IN p_date DATE)
BEGIN
    SELECT
        p_date AS summary_date,
        COALESCE((SELECT SUM(m.actual_students) FROM meals m WHERE m.meal_date = p_date), 0) AS total_attendance,
        COALESCE((SELECT SUM(fp.quantity_prepared)
                  FROM food_preparation fp
                  JOIN meals m ON m.meal_id = fp.meal_id
                  WHERE m.meal_date = p_date), 0) AS total_prepared_kg,
        COALESCE((SELECT SUM(fw.quantity_wasted)
                  FROM food_waste fw
                  JOIN meals m ON m.meal_id = fw.meal_id
                  WHERE m.meal_date = p_date), 0) AS total_wasted_kg,
        ROUND(
            CASE WHEN COALESCE((SELECT SUM(fp.quantity_prepared)
                                 FROM food_preparation fp
                                 JOIN meals m ON m.meal_id = fp.meal_id
                                 WHERE m.meal_date = p_date), 0) = 0 THEN 0
                 ELSE
                    (SELECT SUM(fw.quantity_wasted) FROM food_waste fw JOIN meals m ON m.meal_id = fw.meal_id WHERE m.meal_date = p_date)
                    / (SELECT SUM(fp.quantity_prepared) FROM food_preparation fp JOIN meals m ON m.meal_id = fp.meal_id WHERE m.meal_date = p_date)
                    * 100
            END, 2
        ) AS wastage_percentage;
END $$

-- ---------------------------------------------------------------------
-- GetWeeklyWasteReport(p_start_date, p_end_date)
-- Returns per-day waste totals across a date range, plus a grand total.
-- ---------------------------------------------------------------------
DROP PROCEDURE IF EXISTS GetWeeklyWasteReport $$
CREATE PROCEDURE GetWeeklyWasteReport(IN p_start_date DATE, IN p_end_date DATE)
BEGIN
    SELECT * FROM daily_wastage_summary WHERE meal_date BETWEEN p_start_date AND p_end_date ORDER BY meal_date;

    SELECT
        COALESCE(SUM(fw.quantity_wasted), 0) AS grand_total_wasted_kg
    FROM food_waste fw
    JOIN meals m ON m.meal_id = fw.meal_id
    WHERE m.meal_date BETWEEN p_start_date AND p_end_date;
END $$

-- ---------------------------------------------------------------------
-- GenerateMealRecommendation(p_meal_id)
-- Explainable weighted-average prediction (no ML dependency).
--
-- Expected attendance = weighted blend of:
--   - Same-weekday historical average attendance (weight 0.5)
--   - Last-3-occurrences-of-this-meal-type average attendance (weight 0.3)
--   - This meal's currently confirmed attendance count (weight 0.2)
--
-- Recommended portions = expected attendance + safety buffer,
--   where the buffer shrinks as historical wastage % for this meal
--   type rises (no point over-preparing into a meal that always wastes).
--
-- Confidence score = based on how much historical data was available.
--
-- The result is both returned AND persisted into `predictions`, so
-- predicted vs actual can be compared later for accuracy reporting.
-- ---------------------------------------------------------------------
DROP PROCEDURE IF EXISTS GenerateMealRecommendation $$
CREATE PROCEDURE GenerateMealRecommendation(IN p_meal_id INT)
BEGIN
    DECLARE v_meal_date DATE;
    DECLARE v_meal_type VARCHAR(20);
    DECLARE v_weekday_avg DECIMAL(8,2) DEFAULT 0;
    DECLARE v_weekday_samples INT DEFAULT 0;
    DECLARE v_recent_avg DECIMAL(8,2) DEFAULT 0;
    DECLARE v_recent_samples INT DEFAULT 0;
    DECLARE v_confirmed_count INT DEFAULT 0;
    DECLARE v_expected_attendance INT;
    DECLARE v_avg_wastage_pct DECIMAL(6,2) DEFAULT 0;
    DECLARE v_safety_buffer INT;
    DECLARE v_recommended_portions INT;
    DECLARE v_expected_waste DECIMAL(8,2);
    DECLARE v_confidence DECIMAL(5,2);

    SELECT meal_date, meal_type INTO v_meal_date, v_meal_type
    FROM meals WHERE meal_id = p_meal_id;

    -- Same-weekday historical average (up to the last 8 occurrences, excluding this meal)
    SELECT AVG(actual_students), COUNT(*) INTO v_weekday_avg, v_weekday_samples
    FROM (
        SELECT actual_students
        FROM meals
        WHERE meal_type = v_meal_type
          AND meal_date < v_meal_date
          AND actual_students > 0
          AND DAYOFWEEK(meal_date) = DAYOFWEEK(v_meal_date)
        ORDER BY meal_date DESC
        LIMIT 8
    ) t;

    -- Recent trend: last 3 occurrences of this meal type, any weekday
    SELECT AVG(actual_students), COUNT(*) INTO v_recent_avg, v_recent_samples
    FROM (
        SELECT actual_students
        FROM meals
        WHERE meal_type = v_meal_type
          AND meal_date < v_meal_date
          AND actual_students > 0
        ORDER BY meal_date DESC
        LIMIT 3
    ) t;

    -- Confirmed attendance already logged for this specific meal (if any)
    SELECT COUNT(*) INTO v_confirmed_count
    FROM attendance
    WHERE meal_id = p_meal_id AND attendance_status IN ('Confirmed','Attended');

    SET v_weekday_avg = COALESCE(v_weekday_avg, 0);
    SET v_recent_avg  = COALESCE(v_recent_avg, 0);

    -- Weighted blend; if a signal has no data, its weight is redistributed to the others
    IF v_weekday_samples = 0 AND v_recent_samples = 0 THEN
        SET v_expected_attendance = GREATEST(v_confirmed_count, 1);
    ELSEIF v_weekday_samples = 0 THEN
        SET v_expected_attendance = ROUND((v_recent_avg * 0.7) + (v_confirmed_count * 0.3));
    ELSEIF v_recent_samples = 0 THEN
        SET v_expected_attendance = ROUND((v_weekday_avg * 0.7) + (v_confirmed_count * 0.3));
    ELSE
        SET v_expected_attendance = ROUND((v_weekday_avg * 0.5) + (v_recent_avg * 0.3) + (v_confirmed_count * 0.2));
    END IF;

    -- Never plan fewer portions than confirmed diners.
    SET v_expected_attendance = GREATEST(v_expected_attendance, v_confirmed_count);

    -- Historical wastage % for this meal type (last 14 occurrences) informs the safety buffer
    SELECT ROUND(AVG(mv.wastage_percentage), 2) INTO v_avg_wastage_pct
    FROM (
        SELECT wastage_percentage
        FROM meal_performance_view
        WHERE meal_type = v_meal_type AND meal_date < v_meal_date
        ORDER BY meal_date DESC
        LIMIT 14
    ) mv;
    SET v_avg_wastage_pct = COALESCE(v_avg_wastage_pct, 5.0);

    -- Buffer: base 5% of expected attendance, halved if this meal type historically wastes a lot
    SET v_safety_buffer = CASE
        WHEN v_avg_wastage_pct > 10 THEN GREATEST(ROUND(v_expected_attendance * 0.02), 3)
        ELSE GREATEST(ROUND(v_expected_attendance * 0.05), 5)
    END;

    SET v_recommended_portions = v_expected_attendance + v_safety_buffer;
    SET v_expected_waste = ROUND(v_recommended_portions * (v_avg_wastage_pct / 100), 1);

    -- Confidence scales with how much historical data backed the estimate
    SET v_confidence = LEAST(95, 50 + (v_weekday_samples * 4) + (v_recent_samples * 5));

    INSERT INTO predictions (meal_id, predicted_students, recommended_portions, expected_waste, confidence_score)
    VALUES (p_meal_id, v_expected_attendance, v_recommended_portions, v_expected_waste, v_confidence);

    SELECT
        p_meal_id AS meal_id,
        v_meal_date AS meal_date,
        v_meal_type AS meal_type,
        v_expected_attendance AS predicted_students,
        v_recommended_portions AS recommended_portions,
        v_expected_waste AS expected_waste,
        v_confidence AS confidence_score;
END $$

DELIMITER ;
