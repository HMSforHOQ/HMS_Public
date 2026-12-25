-- =====================================================================
--  HMS - 04_map.sql : hospital map (sample distances in metres)
--  Loaded whenever the corridor table is empty. Room names match room.room_number.
--  Two ways lead to floor 3: the main elevator and the longer staff stairs.
-- =====================================================================
INSERT INTO corridor (place_a, place_b, metres) VALUES
('Main entrance', 'Reception',     15),
('Reception',     'Emergency',     40),
('Reception',     'Elevator F1',   25),
('Reception',     'Pharmacy',      20),
('Emergency',     'A-101',         30),
('Emergency',     'Elevator F1',   35),
('A-101',         'A-102',          8),
('A-102',         'A-103',          8),
('A-103',         'A-104',          8),
('A-104',         'Elevator F1',   12),
('Elevator F1',   'Elevator F2',   10),
('Elevator F2',   'Elevator F3',   10),
('Elevator F2',   'Laboratory',    18),
('Elevator F2',   'B-201',         14),
('B-201',         'B-202',          8),
('B-202',         'B-203',         10),
('B-203',         'B-204',         10),
('B-204',         'Stairs F2',      6),
('Stairs F2',     'Stairs F3',     14),
('Stairs F3',     'C-304',          6),
('Elevator F3',   'C-301',         16),
('C-301',         'C-302',         10),
('C-302',         'C-303',         10),
('C-303',         'C-304',          8);
