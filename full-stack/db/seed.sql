-- Seed initial data for Ledger & Reel

INSERT OR IGNORE INTO tracker_items (id, title, type, status, region, industry, language, rating, release_year, completed_date)
VALUES 
('1', 'Money Heist', 'Web Series', 'Completed', 'Non-Indian', 'Other', 'Spanish', 9, 2017, '2026-07-18'),
('2', 'One Piece', 'Anime Series', 'Watching', 'Non-Indian', 'Other', 'Japanese', NULL, 1999, NULL),
('3', 'Kalki 2898 AD', 'Indian Movie', 'Completed', 'Indian', 'Tollywood', 'Telugu', 9, 2024, '2026-07-15'),
('4', 'Stranger Things', 'Web Series', 'Want to Watch', 'Non-Indian', 'Other', 'English', NULL, 2016, NULL);

INSERT OR IGNORE INTO bill_services (id, name, category, cost, cycle, status, next_renewal)
VALUES
('b1', 'Netflix', 'OTT', 649, 'Monthly', 'Active', '2026-09-14'),
('b2', 'Airtel Broadband', 'Utilities', 999, 'Monthly', 'Active', '2026-09-20'),
('b3', 'Prime Video', 'OTT', 299, 'Monthly', 'Active', '2026-10-02');

INSERT OR IGNORE INTO game_items (id, title, genre, platform, status, hours_played)
VALUES
('g1', 'Elden Ring', 'RPG', 'PC', 'Playing', 64),
('g2', 'Hades II', 'Action', 'PC', 'Completed', 22),
('g3', 'Baldur''s Gate 3', 'RPG', 'PS5', 'Backlog', 0);
