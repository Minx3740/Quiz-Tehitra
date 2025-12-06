-- ============================================================
-- MIGRATION COMPLÈTE: Passage au schéma normalisé
-- Suppression des colonnes legacy 'theme' et 'section' texte
-- ============================================================
-- ATTENTION: Vérifier que tous les thèmes/sections existent dans 
-- les tables themes et sections avant de supprimmer les colonnes legacy

USE quiz_db;

-- 1. Créer les tables themes et sections si elles n'existent pas
CREATE TABLE IF NOT EXISTS themes (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE,
  slug VARCHAR(100) NOT NULL,
  description TEXT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS sections (
  id INT AUTO_INCREMENT PRIMARY KEY,
  theme_id INT,
  name VARCHAR(100) NOT NULL,
  slug VARCHAR(100) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (theme_id) REFERENCES themes(id) ON DELETE CASCADE,
  UNIQUE KEY (theme_id, name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 2. Migrer les thèmes textes vers la table themes (éviter les doublons)
INSERT IGNORE INTO themes (name, slug, description)
SELECT DISTINCT theme, LOWER(REPLACE(theme, ' ', '-')), NULL
FROM questions
WHERE theme IS NOT NULL AND theme != '';

-- 3. Migrer les sections textes vers la table sections
-- Technique: pour chaque paire (theme, section), créer l'entrée
INSERT IGNORE INTO sections (theme_id, name, slug)
SELECT DISTINCT t.id, q.section, LOWER(REPLACE(q.section, ' ', '-'))
FROM questions q
JOIN themes t ON q.theme = t.name
WHERE q.section IS NOT NULL AND q.section != '';

-- 4. Mettre à jour la colonne theme_id
UPDATE questions q
SET q.theme_id = (SELECT id FROM themes t WHERE t.name = q.theme)
WHERE q.theme IS NOT NULL AND q.theme_id IS NULL;

-- 5. Mettre à jour la colonne section_id
UPDATE questions q
SET q.section_id = (SELECT id FROM sections s WHERE s.name = q.section AND s.theme_id = q.theme_id)
WHERE q.section IS NOT NULL AND q.section_id IS NULL;

-- 6. Vérifier les données migrées
SELECT 
  COUNT(*) as total_questions,
  SUM(CASE WHEN theme_id IS NOT NULL THEN 1 ELSE 0 END) as with_theme_id,
  SUM(CASE WHEN section_id IS NOT NULL THEN 1 ELSE 0 END) as with_section_id,
  SUM(CASE WHEN theme IS NOT NULL THEN 1 ELSE 0 END) as still_has_legacy_theme,
  SUM(CASE WHEN section IS NOT NULL THEN 1 ELSE 0 END) as still_has_legacy_section
FROM questions;

-- 7. OPTIONNEL: Supprimer les colonnes legacy après vérification
-- ALTER TABLE questions DROP COLUMN theme;
-- ALTER TABLE questions DROP COLUMN section;

-- 8. Ajouter des indexes pour optimiser les performances
ALTER TABLE questions ADD INDEX idx_theme_id (theme_id);
ALTER TABLE questions ADD INDEX idx_section_id (section_id);
ALTER TABLE reponses ADD INDEX idx_question_id (question_id);
ALTER TABLE themes ADD INDEX idx_slug (slug);
ALTER TABLE sections ADD INDEX idx_theme_id_name (theme_id, name);

-- Fin de la migration
