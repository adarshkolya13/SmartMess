-- =====================================================================
-- SmartMess — sample_queries.sql
-- Standalone demonstration queries (spec section 16). The backend
-- uses equivalent parameterized versions of these; kept here as a
-- readable reference for the DBMS viva / demo.
-- =====================================================================

USE smartmess_db;

-- 1. Total food wasted today
SELECT COALESCE(SUM(fw.quantity_wasted), 0) AS total_wasted_today_kg
FROM food_waste fw
JOIN meals m ON m.meal_id = fw.meal_id
WHERE m.meal_date = CURDATE();

-- 2. Most wasted food (all-time)
SELECT fi.item_name, SUM(fw.quantity_wasted) AS total_wasted_kg
FROM food_waste fw
JOIN food_items fi ON fi.food_item_id = fw.food_item_id
GROUP BY fi.item_name
ORDER BY total_wasted_kg DESC
LIMIT 5;

-- 3. Average attendance by weekday
SELECT DAYNAME(meal_date) AS weekday, ROUND(AVG(actual_students), 1) AS avg_attendance
FROM meals
GROUP BY DAYOFWEEK(meal_date), DAYNAME(meal_date)
ORDER BY DAYOFWEEK(meal_date);

-- 4. Most popular meal item (high average rating + low relative wastage)
SELECT
    fi.item_name,
    ROUND(AVG(f.rating), 2) AS avg_rating,
    COALESCE(SUM(fw.quantity_wasted), 0) AS total_wasted_kg
FROM food_items fi
LEFT JOIN feedback f ON f.food_item_id = fi.food_item_id
LEFT JOIN food_waste fw ON fw.food_item_id = fi.food_item_id
GROUP BY fi.item_name
HAVING avg_rating IS NOT NULL
ORDER BY avg_rating DESC, total_wasted_kg ASC
LIMIT 5;

-- 5. Weekly wastage trend (last 7 days)
SELECT meal_date, total_wasted_kg, wastage_percentage
FROM daily_wastage_summary
WHERE meal_date >= DATE_SUB(CURDATE(), INTERVAL 6 DAY)
ORDER BY meal_date;

-- 6. Supplier expenditure
SELECT supplier_name, total_expenditure
FROM supplier_purchase_summary
ORDER BY total_expenditure DESC;

-- 7. Compare preparation vs wastage per meal
SELECT
    m.meal_date, m.meal_type,
    fi.item_name,
    fp.quantity_prepared,
    COALESCE(fw.quantity_wasted, 0) AS quantity_wasted
FROM food_preparation fp
JOIN meals m ON m.meal_id = fp.meal_id
JOIN food_items fi ON fi.food_item_id = fp.food_item_id
LEFT JOIN food_waste fw ON fw.meal_id = fp.meal_id AND fw.food_item_id = fp.food_item_id
ORDER BY m.meal_date DESC, m.meal_type
LIMIT 50;

-- 8. Meals with above-average wastage (subquery)
SELECT meal_id, meal_date, meal_type, wastage_percentage
FROM meal_performance_view
WHERE wastage_percentage > (
    SELECT AVG(wastage_percentage) FROM meal_performance_view WHERE wastage_percentage > 0
)
ORDER BY wastage_percentage DESC;
