-- 1. ROLES
INSERT INTO roles (role_id, role_name)
VALUES
    (1, 'Regular User'),
    (2, 'Administrator'),
    (3, 'Moderator');


-- 2. AMENITIES
INSERT INTO amenities (name_en, name_ka)
VALUES
    ('Wi-Fi', 'Wi-Fi'),
    ('Quiet Atmosphere', 'მშვიდი გარემო'),
    ('Laptop Friendly', 'ლეპტოპისთვის მოსახერხებელი'),
    ('Outdoor Seating', 'გარე დასაჯდომი ადგილი'),
    ('Pet Friendly', 'შინაური ცხოველებისთვის შესაფერისი');


-- 3. FOOD CATEGORIES
INSERT INTO food_categories (name_en, name_ka)
VALUES
    ('Georgian', 'ქართული'),
    ('Asian', 'აზიური'),
    ('Mexican', 'მექსიკური'),
    ('Italian', 'იტალიური');


-- 4. FICTIONAL CAFES
INSERT INTO cafes
(
    name_en,
    name_ka,
    description_en,
    description_ka,
    neighborhood_en,
    neighborhood_ka,
    address_en,
    address_ka,
    latitude,
    longitude,
    price_level,
    opening_hours
)
VALUES

(
    'Rustaveli Brew',
    'რუსთაველის ბრიუ',
    'Modern city cafe suitable for coffee, studying, and casual meetings.',
    'თანამედროვე ქალაქის კაფე, რომელიც შესაფერისია ყავის დასალევად, სწავლისა და არაფორმალური შეხვედრებისთვის.',
    'Rustaveli',
    'რუსთაველი',
    '12 Rustaveli Avenue, Tbilisi',
    'რუსთაველის გამზირი 12, თბილისი',
    41.700600,
    44.795900,
    2,
    '08:00-22:00'
),

(
    'Vake Corner',
    'ვაკის კუთხე',
    'Relaxed neighborhood cafe with comfortable seating and a calm atmosphere.',
    'მყუდრო უბნის კაფე კომფორტული დასაჯდომი ადგილებითა და მშვიდი გარემოთი.',
    'Vake',
    'ვაკე',
    '34 Chavchavadze Avenue, Tbilisi',
    'ჭავჭავაძის გამზირი 34, თბილისი',
    41.710500,
    44.764900,
    2,
    '08:00-22:00'
),

(
    'Old Town Coffee House',
    'ძველი ქალაქის ყავის სახლი',
    'Cozy cafe inspired by the atmosphere of historic Tbilisi.',
    'მყუდრო კაფე, რომელიც ისტორიული თბილისის ატმოსფეროთია შთაგონებული.',
    'Old Tbilisi',
    'ძველი თბილისი',
    '15 Kote Abkhazi Street, Tbilisi',
    'კოტე აფხაზის ქუჩა 15, თბილისი',
    41.691600,
    44.806100,
    2,
    '09:00-23:00'
),

(
    'Saburtalo Beans',
    'საბურთალოს ბინსი',
    'Casual cafe designed for students, remote workers, and coffee lovers.',
    'მყუდრო კაფე სტუდენტებისთვის, დისტანციური თანამშრომლებისა და ყავის მოყვარულებისთვის.',
    'Saburtalo',
    'საბურთალო',
    '28 Pekini Avenue, Tbilisi',
    'პეკინის გამზირი 28, თბილისი',
    41.724800,
    44.770900,
    1,
    '08:00-21:00'
),

(
    'Vera Coffee Lab',
    'ვერას ყავის ლაბორატორია',
    'Contemporary coffee shop with a quiet and minimalist interior.',
    'თანამედროვე ყავის კაფე მშვიდი და მინიმალისტური ინტერიერით.',
    'Vera',
    'ვერა',
    '21 Barnovi Street, Tbilisi',
    'ბარნოვის ქუჩა 21, თბილისი',
    41.706100,
    44.786700,
    2,
    '08:30-22:00'
),

(
    'Freedom Cup',
    'თავისუფლების ფინჯანი',
    'Central cafe offering coffee, snacks, and a lively city atmosphere.',
    'ცენტრალური კაფე, რომელიც ყავას, წასახემსებელ პროდუქტებსა და ქალაქის აქტიურ ატმოსფეროს გთავაზობთ.',
    'Sololaki',
    'სოლოლაკი',
    '8 Leonidze Street, Tbilisi',
    'ლეონიძის ქუჩა 8, თბილისი',
    41.692900,
    44.799800,
    2,
    '09:00-23:00'
),

(
    'Mziuri Cafe',
    'მზიური კაფე',
    'Bright cafe near green spaces with indoor and outdoor seating.',
    'ნათელი კაფე მწვანე სივრცეებთან ახლოს, შიდა და გარე დასაჯდომი ადგილებით.',
    'Vake',
    'ვაკე',
    '18 Chavchavadze Avenue, Tbilisi',
    'ჭავჭავაძის გამზირი 18, თბილისი',
    41.708900,
    44.773300,
    2,
    '09:00-21:00'
),

(
    'Tbilisi Roasters',
    'თბილისი როსთერსი',
    'Specialty-style fictional coffee shop focused on freshly prepared coffee.',
    'სპეციალიზებული ტიპის კაფე, რომელიც ახლად მომზადებულ ყავაზეა ორიენტირებული.',
    'Marjanishvili',
    'მარჯანიშვილი',
    '42 Aghmashenebeli Avenue, Tbilisi',
    'აღმაშენებლის გამზირი 42, თბილისი',
    41.709100,
    44.797800,
    2,
    '08:00-22:00'
),

(
    'Garden Beans',
    'გარდენ ბინსი',
    'Peaceful cafe with a garden-inspired environment.',
    'მშვიდი კაფე ბაღით შთაგონებული გარემოთი.',
    'Vake',
    'ვაკე',
    '7 Paliashvili Street, Tbilisi',
    'ფალიაშვილის ქუჩა 7, თბილისი',
    41.711700,
    44.775800,
    3,
    '09:00-22:00'
),

(
    'Metro Mug',
    'მეტრო მუგი',
    'Affordable cafe convenient for students and commuters.',
    'ხელმისაწვდომი კაფე, რომელიც მოსახერხებელია სტუდენტებისა და მგზავრებისთვის.',
    'Saburtalo',
    'საბურთალო',
    '16 Vazha-Pshavela Avenue, Tbilisi',
    'ვაჟა-ფშაველას გამზირი 16, თბილისი',
    41.727500,
    44.766300,
    1,
    '07:30-21:00'
),

(
    'Avlabari Coffee Point',
    'ავლაბრის ყავის კუთხე',
    'Friendly local cafe with a casual atmosphere and city views nearby.',
    'მეგობრული ადგილობრივი კაფე არაფორმალური გარემოთი და ახლომდებარე ქალაქის ხედებით.',
    'Avlabari',
    'ავლაბარი',
    '11 Ketevan Tsamebuli Avenue, Tbilisi',
    'ქეთევან წამებულის გამზირი 11, თბილისი',
    41.691900,
    44.815500,
    1,
    '08:30-21:30'
),

(
    'Vera Garden Cafe',
    'ვერას ბაღის კაფე',
    'Comfortable neighborhood cafe with outdoor seating.',
    'კომფორტული უბნის კაფე გარე დასაჯდომი ადგილებით.',
    'Vera',
    'ვერა',
    '9 Petriashvili Street, Tbilisi',
    'პეტრიაშვილის ქუჩა 9, თბილისი',
    41.707600,
    44.784100,
    2,
    '09:00-22:30'
),

(
    'Liberty Beans',
    'ლიბერთი ბინსი',
    'Busy central cafe suitable for quick coffee stops and informal meetings.',
    'ხალხმრავალი ცენტრალური კაფე სწრაფი ყავის შესვენებისა და არაფორმალური შეხვედრებისთვის.',
    'City Center',
    'ქალაქის ცენტრი',
    '5 Pushkin Street, Tbilisi',
    'პუშკინის ქუჩა 5, თბილისი',
    41.694000,
    44.802000,
    2,
    '08:00-23:00'
),

(
    'Dighomi Brew House',
    'დიღმის ბრიუ ჰაუსი',
    'Spacious cafe with a relaxed suburban atmosphere.',
    'ვრცელი კაფე მშვიდი გარეუბნული ატმოსფეროთი.',
    'Dighomi',
    'დიღომი',
    '24 Ljubljana Street, Tbilisi',
    'ლიუბლიანას ქუჩა 24, თბილისი',
    41.769000,
    44.771000,
    2,
    '09:00-22:00'
),

(
    'University Coffee Spot',
    'უნივერსიტეტის ყავის კუთხე',
    'Budget-friendly cafe designed for students and laptop users.',
    'ხელმისაწვდომი კაფე სტუდენტებისა და ლეპტოპით მომუშავე ადამიანებისთვის.',
    'Saburtalo',
    'საბურთალო',
    '10 University Street, Tbilisi',
    'უნივერსიტეტის ქუჩა 10, თბილისი',
    41.718900,
    44.718900,
    1,
    '08:00-20:00'
),

(
    'Sololaki Hideaway',
    'სოლოლაკის მყუდრო კაფე',
    'Small quiet cafe located among the historic streets of Sololaki.',
    'პატარა მშვიდი კაფე სოლოლაკის ისტორიულ ქუჩებს შორის.',
    'Sololaki',
    'სოლოლაკი',
    '17 Lado Asatiani Street, Tbilisi',
    'ლადო ასათიანის ქუჩა 17, თბილისი',
    41.689900,
    44.799500,
    2,
    '10:00-22:00'
),

(
    'Riverside Cup',
    'რივერსაიდ ფინჯანი',
    'Modern cafe with a relaxed atmosphere near the Mtkvari river.',
    'თანამედროვე კაფე მშვიდი ატმოსფეროთი მტკვრის მდინარესთან ახლოს.',
    'Chughureti',
    'ჩუღურეთი',
    '63 Aghmashenebeli Avenue, Tbilisi',
    'აღმაშენებლის გამზირი 63, თბილისი',
    41.713000,
    44.799000,
    2,
    '08:30-22:30'
),

(
    'Green Door Cafe',
    'მწვანე კარის კაფე',
    'Pet-friendly neighborhood cafe with a casual garden-style setting.',
    'შინაური ცხოველებისთვის შესაფერისი უბნის კაფე არაფორმალური, ბაღის სტილის გარემოთი.',
    'Vake',
    'ვაკე',
    '29 Abashidze Street, Tbilisi',
    'აბაშიძის ქუჩა 29, თბილისი',
    41.711000,
    44.769800,
    2,
    '09:00-22:00'
),

(
    'Morning Owl',
    'დილის ბუ',
    'Early-opening cafe aimed at commuters, students, and remote workers.',
    'ადრე გახსნილი კაფე მგზავრების, სტუდენტებისა და დისტანციურად მომუშავე ადამიანებისთვის.',
    'Marjanishvili',
    'მარჯანიშვილი',
    '18 Marjanishvili Street, Tbilisi',
    'მარჯანიშვილის ქუჩა 18, თბილისი',
    41.710600,
    44.795300,
    1,
    '07:00-21:00'
),

(
    'Mtatsminda View Cafe',
    'მთაწმინდის ხედის კაფე',
    'Premium cafe with a relaxed atmosphere inspired by views over Tbilisi.',
    'პრემიუმ კაფე მშვიდი ატმოსფეროთი, რომელიც თბილისის ხედებითაა შთაგონებული.',
    'Mtatsminda',
    'მთაწმინდა',
    '20 Chonkadze Street, Tbilisi',
    'ჩონქაძის ქუჩა 20, თბილისი',
    41.695000,
    44.788000,
    3,
    '09:00-23:00'
);

WITH image_data(cafe_id, images) AS (
    VALUES
    (
        1,
        jsonb_build_array(
            '/static/cafe_images/cafe_1/1-outside.jpg',
            '/static/cafe_images/cafe_1/1-interior.jpg',
            '/static/cafe_images/cafe_1/1-food.jpg'
        )
    ),
    (
        2,
        jsonb_build_array(
            '/static/cafe_images/cafe_2/2-outside.jpg',
            '/static/cafe_images/cafe_2/2-interior.jpg',
            '/static/cafe_images/cafe_2/2-food.jpg'
        )
    ),
    (
        3,
        jsonb_build_array(
            '/static/cafe_images/cafe_3/3-outside.jpg',
            '/static/cafe_images/cafe_3/3-interior.jpg',
            '/static/cafe_images/cafe_3/3-food.jpg'
        )
    ),
    (
        4,
        jsonb_build_array(
            '/static/cafe_images/cafe_4/4-outside.jpg',
            '/static/cafe_images/cafe_4/4-interior.jpg',
            '/static/cafe_images/cafe_4/4-food.jpg'
        )
    ),
    (
        5,
        jsonb_build_array(
            '/static/cafe_images/cafe_5/5-outside.jpg',
            '/static/cafe_images/cafe_5/5-interior.jpg',
            '/static/cafe_images/cafe_5/5-food.jpg'
        )
    ),
    (
        6,
        jsonb_build_array(
            '/static/cafe_images/cafe_6/6-outside.jpg',
            '/static/cafe_images/cafe_6/6-interior.jpg',
            '/static/cafe_images/cafe_6/6-food.jpg'
        )
    ),
    (
        7,
        jsonb_build_array(
            '/static/cafe_images/cafe_7/7-outside.jpg',
            '/static/cafe_images/cafe_7/7-interior.jpg',
            '/static/cafe_images/cafe_7/7-food.jpg'
        )
    ),
    (
        8,
        jsonb_build_array(
            '/static/cafe_images/cafe_8/8-outside.jpg',
            '/static/cafe_images/cafe_8/8-interior.jpg',
            '/static/cafe_images/cafe_8/8-food.jpg'
        )
    ),
    (
        9,
        jsonb_build_array(
            '/static/cafe_images/cafe_9/9-outside.jpg',
            '/static/cafe_images/cafe_9/9-interior.jpg',
            '/static/cafe_images/cafe_9/9-food.jpg'
        )
    ),
    (
        10,
        jsonb_build_array(
            '/static/cafe_images/cafe_10/10-outside.jpg',
            '/static/cafe_images/cafe_10/10-interior.jpg',
            '/static/cafe_images/cafe_10/10-food.jpg'
        )
    ),
    (
        11,
        jsonb_build_array(
            '/static/cafe_images/cafe_11/11-outside.jpg',
            '/static/cafe_images/cafe_11/11-interior.jpg',
            '/static/cafe_images/cafe_11/11-food.jpg'
        )
    ),
    (
        12,
        jsonb_build_array(
            '/static/cafe_images/cafe_12/12-outside.jpg',
            '/static/cafe_images/cafe_12/12-interior.jpg',
            '/static/cafe_images/cafe_12/12-food.jpg'
        )
    ),
    (
        13,
        jsonb_build_array(
            '/static/cafe_images/cafe_13/13-outside.jpg',
            '/static/cafe_images/cafe_13/13-interior.jpg',
            '/static/cafe_images/cafe_13/13-food.jpg'
        )
    ),
    (
        14,
        jsonb_build_array(
            '/static/cafe_images/cafe_14/14-outside.jpg',
            '/static/cafe_images/cafe_14/14-interior.jpg',
            '/static/cafe_images/cafe_14/14-food.jpg'
        )
    ),
    (
        15,
        jsonb_build_array(
            '/static/cafe_images/cafe_15/15-outside.jpg',
            '/static/cafe_images/cafe_15/15-interior.jpg',
            '/static/cafe_images/cafe_15/15-food.jpg'
        )
    ),
    (
        16,
        jsonb_build_array(
            '/static/cafe_images/cafe_16/16-outside.jpg',
            '/static/cafe_images/cafe_16/16-interior.jpg',
            '/static/cafe_images/cafe_16/16-food.jpg'
        )
    ),
    (
        17,
        jsonb_build_array(
            '/static/cafe_images/cafe_17/17-outside.jpg',
            '/static/cafe_images/cafe_17/17-interior.jpg',
            '/static/cafe_images/cafe_17/17-food.jpg'
        )
    ),
    (
        18,
        jsonb_build_array(
            '/static/cafe_images/cafe_18/18-outside.jpg',
            '/static/cafe_images/cafe_18/18-interior.jpg',
            '/static/cafe_images/cafe_18/18-food.jpg'
        )
    ),
    (
        19,
        jsonb_build_array(
            '/static/cafe_images/cafe_19/19-outside.jpg',
            '/static/cafe_images/cafe_19/19-interior.jpg',
            '/static/cafe_images/cafe_19/19-food.jpg'
        )
    ),
    (
        20,
        jsonb_build_array(
            '/static/cafe_images/cafe_20/20-outside.jpg',
            '/static/cafe_images/cafe_20/20-interior.jpg',
            '/static/cafe_images/cafe_20/20-food.jpg'
        )
    )
)

UPDATE cafes AS c
SET image_url = image_data.images
FROM image_data
WHERE c.cafe_id = image_data.cafe_id;



-- 5. CAFE AMENITIES
--
-- Amenity IDs:
-- 1 = Wi-Fi
-- 2 = Quiet Atmosphere
-- 3 = Laptop Friendly
-- 4 = Outdoor Seating
-- 5 = Pet Friendly
INSERT INTO cafe_amenities (cafe_id, amenity_id)
VALUES

-- Rustaveli Brew
(1, 1), (1, 2), (1, 3),

-- Vake Corner
(2, 1), (2, 2), (2, 4), (2, 5),

-- Old Town Coffee House
(3, 1), (3, 4),

-- Saburtalo Beans
(4, 1), (4, 3),

-- Vera Coffee Lab
(5, 1), (5, 2), (5, 3),

-- Freedom Cup
(6, 1), (6, 4),

-- Mziuri Cafe
(7, 1), (7, 4), (7, 5),

-- Tbilisi Roasters
(8, 1), (8, 2), (8, 3),

-- Garden Beans
(9, 1), (9, 2), (9, 4), (9, 5),

-- Metro Mug
(10, 1), (10, 3),

-- Avlabari Coffee Point
(11, 1), (11, 4),

-- Vera Garden Cafe
(12, 1), (12, 2), (12, 4), (12, 5),

-- Liberty Beans
(13, 1), (13, 3),

-- Dighomi Brew House
(14, 1), (14, 3), (14, 4), (14, 5),

-- University Coffee Spot
(15, 1), (15, 2), (15, 3),

-- Sololaki Hideaway
(16, 1), (16, 2),

-- Riverside Cup
(17, 1), (17, 3), (17, 4),

-- Green Door Cafe
(18, 1), (18, 2), (18, 4), (18, 5),

-- Morning Owl
(19, 1), (19, 3),

-- Mtatsminda View Cafe
(20, 1), (20, 2), (20, 4);



-- 6. CAFE FOOD CATEGORIES
--
-- Category IDs:
-- 1 = Georgian
-- 2 = Asian
-- 3 = Mexican
-- 4 = Italian
INSERT INTO cafe_food_categories (cafe_id, category_id)
VALUES

-- Rustaveli Brew
(1, 1), (1, 4),

-- Vake Corner
(2, 1), (2, 4),

-- Old Town Coffee House
(3, 1),

-- Saburtalo Beans
(4, 2), (4, 4),

-- Vera Coffee Lab
(5, 4),

-- Freedom Cup
(6, 1), (6, 4),

-- Mziuri Cafe
(7, 1),

-- Tbilisi Roasters
(8, 1), (8, 4),

-- Garden Beans
(9, 2), (9, 4),

-- Metro Mug
(10, 2),

-- Avlabari Coffee Point
(11, 1),

-- Vera Garden Cafe
(12, 1), (12, 4),

-- Liberty Beans
(13, 2), (13, 4),

-- Dighomi Brew House
(14, 1),

-- University Coffee Spot
(15, 2), (15, 3),

-- Sololaki Hideaway
(16, 1),

-- Riverside Cup
(17, 1), (17, 4),

-- Green Door Cafe
(18, 2), (18, 4),

-- Morning Owl
(19, 3), (19, 4),

-- Mtatsminda View Cafe
(20, 1), (20, 4);
