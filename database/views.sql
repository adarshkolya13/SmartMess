-- =====================================================================
-- SmartMess — views.sql
-- Views that simplify dashboard/report queries. The backend should
-- read from these instead of re-deriving the same aggregates in JS.
-- =====================================================================

USE smartmess_db;

-- ---------------------------------------------------------------------
-- daily_wastage_summary
-- One row per calendar date: total prepared, total wasted, wastage %.
-- ---------------------------------------------------------------------
CREATE OR REPLACE VIEW daily_wastage_summary AS
SELECT
    m.meal_date,
    COALESCE(SUM(fp.quantity_prepared), 0)                          AS total_prepared_kg,
    COALESCE(SUM(fw.total_wasted), 0)                               AS total_wasted_kg,
    ROUND(
        CASE WHEN COALESCE(SUM(fp.quantity_prepared), 0) = 0 THEN 0
             ELSE (COALESCE(SUM(fw.total_wasted), 0) / SUM(fp.quantity_prepared)) * 100
        END, 2
    ) AS wastage_percentage
FROM meals m
LEFT JOIN (SELECT meal_id, SUM(quantity_prepared) AS quantity_prepared FROM food_preparation GROUP BY meal_id) fp ON fp.meal_id = m.meal_id
LEFT JOIN (
    SELECT meal_id, SUM(quantity_wasted) AS total_wasted
    FROM food_waste
    GROUP BY meal_id
) fw ON fw.meal_id = m.meal_id
GROUP BY m.meal_date
ORDER BY m.meal_date;

-- ---------------------------------------------------------------------
-- meal_performance_view
-- One row per meal: expected vs actual attendance, prepared vs wasted.
-- ---------------------------------------------------------------------
CREATE OR REPLACE VIEW meal_performance_view AS
SELECT
    m.meal_id,
    m.meal_date,
    m.meal_type,
    m.expected_students,
    m.actual_students,
    m.status,
    COALESCE(prep.total_prepared_portions, 0)  AS total_prepared_portions,
    COALESCE(prep.total_prepared_kg, 0)        AS total_prepared_kg,
    COALESCE(waste.total_wasted_kg, 0)         AS total_wasted_kg,
    ROUND(
        CASE WHEN COALESCE(prep.total_prepared_kg, 0) = 0 THEN 0
             ELSE (COALESCE(waste.total_wasted_kg, 0) / prep.total_prepared_kg) * 100
        END, 2
    ) AS wastage_percentage
FROM meals m
LEFT JOIN (
    SELECT meal_id,
           SUM(portions_prepared) AS total_prepared_portions,
           SUM(quantity_prepared) AS total_prepared_kg
    FROM food_preparation
    GROUP BY meal_id
) prep ON prep.meal_id = m.meal_id
LEFT JOIN (
    SELECT meal_id, SUM(quantity_wasted) AS total_wasted_kg
    FROM food_waste
    GROUP BY meal_id
) waste ON waste.meal_id = m.meal_id;

-- ---------------------------------------------------------------------
-- student_attendance_summary
-- One row per student: meals attended, meals confirmed, attendance rate.
-- ---------------------------------------------------------------------
CREATE OR REPLACE VIEW student_attendance_summary AS
SELECT
    s.student_id,
    s.name,
    s.department,
    s.year,
    COUNT(a.attendance_id) AS total_records,
    SUM(CASE WHEN a.attendance_status = 'Attended' THEN 1 ELSE 0 END) AS meals_attended,
    SUM(CASE WHEN a.attendance_status = 'No-show' THEN 1 ELSE 0 END)  AS meals_missed,
    ROUND(
        CASE WHEN COUNT(a.attendance_id) = 0 THEN 0
             ELSE SUM(CASE WHEN a.attendance_status = 'Attended' THEN 1 ELSE 0 END) / COUNT(a.attendance_id) * 100
        END, 2
    ) AS attendance_rate_pct
FROM students s
LEFT JOIN attendance a ON a.student_id = s.student_id
GROUP BY s.student_id, s.name, s.department, s.year;

-- ---------------------------------------------------------------------
-- supplier_purchase_summary
-- One row per supplier: number of purchases, total spend, last purchase.
-- ---------------------------------------------------------------------
CREATE OR REPLACE VIEW supplier_purchase_summary AS
SELECT
    sp.supplier_id,
    sp.supplier_name,
    COUNT(p.purchase_id)        AS total_purchases,
    COALESCE(SUM(p.total_cost), 0) AS total_expenditure,
    MAX(p.purchase_date)        AS last_purchase_date
FROM suppliers sp
LEFT JOIN purchases p ON p.supplier_id = sp.supplier_id
GROUP BY sp.supplier_id, sp.supplier_name;

-- ---------------------------------------------------------------------
-- item_wastage_summary
-- Supports "Top Wasted Items" card — total waste per food item.
-- ---------------------------------------------------------------------
CREATE OR REPLACE VIEW item_wastage_summary AS
SELECT
    fi.food_item_id,
    fi.item_name,
    fi.category,
    COALESCE(SUM(fw.quantity_wasted), 0) AS total_wasted_kg,
    COUNT(fw.waste_id) AS waste_events
FROM food_items fi
LEFT JOIN food_waste fw ON fw.food_item_id = fi.food_item_id
GROUP BY fi.food_item_id, fi.item_name, fi.category;

-- ---------------------------------------------------------------------
-- meal_type_wastage_summary
-- Supports "Meal-wise Wastage" donut chart.
-- ---------------------------------------------------------------------
CREATE OR REPLACE VIEW meal_type_wastage_summary AS
SELECT
    m.meal_type,
    COALESCE(SUM(fw.quantity_wasted), 0) AS total_wasted_kg
FROM meals m
LEFT JOIN food_waste fw ON fw.meal_id = m.meal_id
GROUP BY m.meal_type;
