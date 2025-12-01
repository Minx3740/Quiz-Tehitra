-- Script SQL pour créer la base quiz_db et insérer des exemples
DROP DATABASE IF EXISTS quiz_db;
CREATE DATABASE quiz_db CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci;
USE quiz_db;

-- Table themes
CREATE TABLE themes (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE,
  slug VARCHAR(100) NOT NULL,
  description TEXT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Table sections
CREATE TABLE sections (
  id INT AUTO_INCREMENT PRIMARY KEY,
  theme_id INT NOT NULL,
  name VARCHAR(100) NOT NULL,
  slug VARCHAR(100) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (theme_id) REFERENCES themes(id) ON DELETE CASCADE,
  UNIQUE KEY (theme_id, name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Table questions (normalized schema)
CREATE TABLE questions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  theme_id INT NOT NULL,
  section_id INT NULL,
  question TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (theme_id) REFERENCES themes(id) ON DELETE CASCADE,
  FOREIGN KEY (section_id) REFERENCES sections(id) ON DELETE SET NULL,
  INDEX idx_theme_id (theme_id),
  INDEX idx_section_id (section_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Table reponses
CREATE TABLE reponses (
  id INT AUTO_INCREMENT PRIMARY KEY,
  question_id INT NOT NULL,
  reponse TEXT NOT NULL,
  est_correcte TINYINT(1) NOT NULL DEFAULT 0,
  FOREIGN KEY (question_id) REFERENCES questions(id) ON DELETE CASCADE,
  INDEX idx_question_id (question_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ============================================================
-- DONNÉES D'EXEMPLE
-- ============================================================

-- Insérer les thèmes
INSERT INTO themes (name, slug, description) VALUES
('Histoire', 'histoire', 'Questions sur l\'histoire mondiale et française'),
('Science', 'science', 'Questions scientifiques: chimie, biologie, astronomie'),
('Géographie', 'geographie', 'Questions de géographie');

-- Insérer les sections pour Histoire
INSERT INTO sections (theme_id, name, slug) VALUES
(1, 'Révolution', 'revolution'),
(1, 'Personnalités', 'personnalites'),
(1, 'Antiquité', 'antiquite');

-- Insérer les sections pour Science
INSERT INTO sections (theme_id, name, slug) VALUES
(2, 'Chimie', 'chimie'),
(2, 'Astronomie', 'astronomie'),
(2, 'Biologie', 'biologie');

-- Insérer les sections pour Géographie
INSERT INTO sections (theme_id, name, slug) VALUES
(3, 'Capitales', 'capitales'),
(3, 'Continents', 'continents'),
(3, 'Montagnes', 'montagnes');

-- Questions Histoire
INSERT INTO questions (theme_id, section_id, question) VALUES
(1, 1, 'Quel est l\'année de la prise de la Bastille ?'),
(1, 2, 'Qui était Napoléon Bonaparte ?'),
(1, 3, 'Quel empire a construit la Grande Muraille ?');

-- Réponses pour Histoire
INSERT INTO reponses (question_id, reponse, est_correcte) VALUES
(1, '1789', 1),
(1, '1776', 0),
(1, '1815', 0),
(1, '1804', 0),

(2, 'Un empereur français', 1),
(2, 'Un roi anglais', 0),
(2, 'Un explorateur', 0),
(2, 'Un scientifique', 0),

(3, 'Chinois', 1),
(3, 'Romain', 0),
(3, 'Perse', 0),
(3, 'Grecs', 0);

-- Questions Science
INSERT INTO questions (theme_id, section_id, question) VALUES
(2, 4, 'Quelle est la formule chimique de l\'eau ?'),
(2, 5, 'Quelle planète est connue comme la planète rouge ?'),
(2, 6, 'Quel est l\'organe principal du système nerveux ?');

-- Réponses pour Science
INSERT INTO reponses (question_id, reponse, est_correcte) VALUES
(4, 'H2O', 1),
(4, 'CO2', 0),
(4, 'O2', 0),
(4, 'NaCl', 0),

(5, 'Mars', 1),
(5, 'Vénus', 0),
(5, 'Jupiter', 0),
(5, 'Mercure', 0),

(6, 'Le cerveau', 1),
(6, 'Le cœur', 0),
(6, 'Le foie', 0),
(6, 'Les poumons', 0);

-- ============================================================
-- Fin de l'initialisation
-- ============================================================
