// backfill_themes_sections.js
// Usage: DB_USER=quizuser DB_PASSWORD= node scripts/backfill_themes_sections.js

const mysql = require('mysql2/promise');

(async function(){
  const DB_HOST = process.env.DB_HOST || 'localhost';
  const DB_USER = process.env.DB_USER || 'quizuser';
  const DB_PASSWORD = process.env.DB_PASSWORD || '';
  const DB_NAME = process.env.DB_NAME || 'quiz_db';
  try{
    const pool = await mysql.createPool({ host: DB_HOST, user: DB_USER, password: DB_PASSWORD, database: DB_NAME, waitForConnections:true, connectionLimit:5 });
    console.log('Connected to DB as', DB_USER);

    // ensure themes table exists
    await pool.query(`CREATE TABLE IF NOT EXISTS themes (
      id INT AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(255) NOT NULL UNIQUE,
      slug VARCHAR(255) NOT NULL UNIQUE,
      description TEXT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB;
    `);

    await pool.query(`CREATE TABLE IF NOT EXISTS sections (
      id INT AUTO_INCREMENT PRIMARY KEY,
      theme_id INT NULL,
      name VARCHAR(255) NOT NULL,
      slug VARCHAR(255),
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      UNIQUE KEY uq_section_theme (theme_id, name)
    ) ENGINE=InnoDB;
    `);

    // backfill themes
    const [themes] = await pool.query("SELECT DISTINCT TRIM(theme) AS name FROM questions WHERE theme IS NOT NULL AND TRIM(theme)<>''");
    for(const t of themes){
      const name = t.name;
      if(!name) continue;
      const slug = name.toLowerCase().replace(/\s+/g,'-');
      try{
        await pool.query('INSERT INTO themes (name,slug) VALUES (?,?)',[name,slug]);
        console.log('Inserted theme',name);
      }catch(e){ /* ignore duplicates */ }
    }

    // backfill sections linked to themes
    const [rows] = await pool.query("SELECT DISTINCT TRIM(theme) AS theme, TRIM(section) AS section FROM questions WHERE section IS NOT NULL AND TRIM(section)<>''");
    for(const r of rows){
      if(!r.section) continue;
      const themeName = r.theme;
      const sectionName = r.section;
      // find theme id
      const [trows] = await pool.query('SELECT id FROM themes WHERE name = ?', [themeName]);
      if(!trows.length) continue;
      const themeId = trows[0].id;
      const slug = sectionName.toLowerCase().replace(/\s+/g,'-');
      try{
        await pool.query('INSERT INTO sections (theme_id,name,slug) VALUES (?,?,?)',[themeId, sectionName, slug]);
        console.log('Inserted section',sectionName,'for theme',themeName);
      }catch(e){ /* ignore duplicates */ }
    }

    // add columns theme_id and section_id if not exist
    const [cols] = await pool.query("SHOW COLUMNS FROM questions LIKE 'theme_id'");
    if(!cols.length) await pool.query('ALTER TABLE questions ADD COLUMN theme_id INT NULL');
    const [cols2] = await pool.query("SHOW COLUMNS FROM questions LIKE 'section_id'");
    if(!cols2.length) await pool.query('ALTER TABLE questions ADD COLUMN section_id INT NULL');

    // fill theme_id and section_id by mapping in JS to avoid collation issues
    const [allThemes] = await pool.query('SELECT id,name FROM themes');
    const themeMap = new Map();
    for(const t of allThemes) themeMap.set((t.name||'').trim().toLowerCase(), t.id);

    const [allSections] = await pool.query('SELECT id,theme_id,name FROM sections');
    const sectionMap = new Map();
    for(const s of allSections) sectionMap.set(`${s.theme_id}||${(s.name||'').trim().toLowerCase()}`, s.id);

    const [questions] = await pool.query('SELECT id,theme,section FROM questions');
    for(const q of questions){
      const qid = q.id;
      const tn = (q.theme||'').trim().toLowerCase();
      const sid = (q.section||'').trim();
      const finalThemeId = themeMap.get(tn) || null;
      let finalSectionId = null;
      if(finalThemeId && sid) {
        finalSectionId = sectionMap.get(`${finalThemeId}||${sid.toLowerCase()}`) || null;
      }
      if(finalThemeId || finalSectionId) {
        await pool.query('UPDATE questions SET theme_id = ?, section_id = ? WHERE id = ?', [finalThemeId, finalSectionId, qid]);
      }
    }

    console.log('Backfill done');
    await pool.end();
  }catch(err){
    console.error('Error in backfill:', err.message || err);
    process.exit(1);
  }
})();
