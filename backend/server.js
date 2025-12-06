const express = require('express');
const cors = require('cors');
const mysql = require('mysql2/promise');
const rateLimit = require('express-rate-limit');
const path = require('path');

const app = express();

// Rate limiting middleware
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // 100 requests per windowMs
  message: 'Trop de requêtes, veuillez réessayer plus tard',
  standardHeaders: true,
  legacyHeaders: false
});

// Stricter limit for write operations
const writeLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30, // 30 write requests per windowMs
  message: 'Trop de modifications, veuillez réessayer plus tard',
  standardHeaders: true,
  legacyHeaders: false
});

// Configure CORS allowlist (default: allow localhost/127.0.0.1 for dev)
const ALLOWED_ORIGINS = process.env.ALLOWED_ORIGINS ? process.env.ALLOWED_ORIGINS.split(',') : ['http://localhost:5500', 'http://localhost:3000'];
app.use(cors({
  origin: function(origin, callback){
    // allow requests with no origin (e.g. mobile apps, curl)
    if(!origin) return callback(null, true);
    // always allow localhost/127.0.0.1 variants in non-production for dev convenience
    if(process.env.NODE_ENV !== 'production'){
      try{
        const u = new URL(origin);
        if(u.hostname === 'localhost' || u.hostname === '127.0.0.1') return callback(null, true);
      }catch(e){ /* ignore malformed */ }
    }
    if(ALLOWED_ORIGINS.indexOf(origin) !== -1) return callback(null, true);
    return callback(new Error('Origin not allowed by CORS'));
  }
}));

// Apply rate limiting
app.use(limiter);

app.use(express.json({ limit: '100kb' }));

// Ensure OPTIONS (CORS preflight) are answered for all routes
app.options('*', cors());

// Serve frontend static files so the backend URL can open the frontend directly
const FRONTEND_DIR = path.join(__dirname, '..', 'frontend');
app.use(express.static(FRONTEND_DIR));
app.get('/', (req, res) => res.sendFile(path.join(FRONTEND_DIR, 'index.html')));

const DB_HOST = process.env.DB_HOST || 'localhost';
const DB_USER = process.env.DB_USER || 'root';
const DB_PASSWORD = process.env.DB_PASSWORD || '';
const DB_NAME = process.env.DB_NAME || 'quiz_db';
const DB_PORT = process.env.DB_PORT ? Number(process.env.DB_PORT) : 3306;

let pool;
async function initDb(){
  pool = await mysql.createPool({ host: DB_HOST, user: DB_USER, password: DB_PASSWORD, database: DB_NAME, port: DB_PORT, waitForConnections: true, connectionLimit: 10 });
}

app.get('/api/health', (req,res)=> res.json({ok:true}));

// Global process-level error handlers
process.on('unhandledRejection', (reason)=>{
  console.error('Unhandled Rejection:', reason);
});
process.on('uncaughtException', (err)=>{
  console.error('Uncaught Exception:', err);
  // In production, consider graceful shutdown here
  process.exit(1);
});

// Helper: get or create theme by name (returns {id,name})
// now accepts optional `conn` (a connection obtained from pool.getConnection()) so
// the operation can participate in an existing transaction when needed.
async function getOrCreateThemeByName(name, conn){
  if(!name) return null;
  name = name.trim();
  const slug = name.toLowerCase().replace(/\s+/g,'-');
  const executor = conn || pool;
  const [rows] = await executor.query('SELECT id,name FROM themes WHERE name = ?', [name]);
  if(rows.length) return rows[0];
  const [ins] = await executor.query('INSERT INTO themes (name, slug) VALUES (?, ?)', [name, slug]);
  return { id: ins.insertId, name };
}

// Helper: get or create section by name and theme_id (returns {id,name})
// accepts optional `conn` to participate in a transaction
async function getOrCreateSectionByName(themeId, name, conn){
  if(!name) return null;
  name = name.trim();
  const slug = name.toLowerCase().replace(/\s+/g,'-');
  const executor = conn || pool;
  const [rows] = await executor.query('SELECT id,name FROM sections WHERE theme_id = ? AND name = ?', [themeId, name]);
  if(rows.length) return rows[0];
  const [ins] = await executor.query('INSERT INTO sections (theme_id, name, slug) VALUES (?, ?, ?)', [themeId, name, slug]);
  return { id: ins.insertId, name };
}


// GET /api/questions/:theme -> retourne questions avec reponses
app.get('/api/questions/:theme', async (req,res)=>{
  const theme = req.params.theme;
  const section = req.query.section; // optional
  try{
    // Support either theme name or theme id
    let themeId = null, themeName = null;
    if(/^[0-9]+$/.test(theme)){
      themeId = Number(theme);
      const [trows] = await pool.query('SELECT id,name FROM themes WHERE id = ?', [themeId]);
      if(trows.length) themeName = trows[0].name;
    }else{
      themeName = theme;
      const [trows] = await pool.query('SELECT id,name FROM themes WHERE name = ?', [themeName]);
      if(trows.length) themeId = trows[0].id;
    }

    // Build query using normalized schema
    let sql = `SELECT q.id AS qid, q.question, q.theme_id, t.name AS theme_name, q.section_id, s.name AS section_name, r.id AS rid, r.reponse, r.est_correcte
                 FROM questions q
                 JOIN themes t ON q.theme_id = t.id
                 LEFT JOIN sections s ON q.section_id = s.id
                 JOIN reponses r ON r.question_id = q.id
                 WHERE 1=1`;
    const params = [];
    if(themeId) { sql += ' AND q.theme_id = ?'; params.push(themeId); }
    if(section && section !== 'mixte'){
      sql += ' AND q.section_id = (SELECT id FROM sections WHERE theme_id = ? AND name = ?)';
      params.push(themeId, section);
    }
    sql += ' ORDER BY q.id, r.id';
    const [rows] = await pool.query(sql, params);
    const questionsMap = new Map();
    for(const row of rows){
      if(!questionsMap.has(row.qid)){
        questionsMap.set(row.qid, { id: row.qid, theme: row.theme_name, theme_id: row.theme_id, question: row.question, section: row.section_name || 'mixte', section_id: row.section_id || null, reponses: [] });
      }
      questionsMap.get(row.qid).reponses.push({ id: row.rid, reponse: row.reponse, est_correcte: row.est_correcte });
    }
    res.json(Array.from(questionsMap.values()));
  }catch(err){
    console.error(err);
    res.status(500).json({error: 'Erreur serveur'});
  }
});

// GET /api/question/:id -> retourne une question unique avec ses réponses
app.get('/api/question/:id', async (req,res)=>{
  const id = Number(req.params.id);
  if(!id) return res.status(400).json({ error: 'ID invalide' });
  try{
  const sql = `SELECT q.id AS qid, q.question, q.theme_id, t.name AS theme_name, q.section_id, s.name AS section_name, r.id AS rid, r.reponse, r.est_correcte
         FROM questions q
         JOIN themes t ON q.theme_id = t.id
         LEFT JOIN sections s ON q.section_id = s.id
         JOIN reponses r ON r.question_id = q.id
         WHERE q.id = ?
         ORDER BY r.id`;
  const [rows] = await pool.query(sql, [id]);
  if(!rows.length) return res.status(404).json({ error: 'Question non trouvée' });
  const q = { id: rows[0].qid, question: rows[0].question, theme: rows[0].theme_name, theme_id: rows[0].theme_id, section: rows[0].section_name || 'mixte', section_id: rows[0].section_id || null, reponses: [] };
  for(const row of rows) q.reponses.push({ id: row.rid, reponse: row.reponse, est_correcte: row.est_correcte });
  res.json(q);
  }catch(err){
    console.error(err);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// PUT /api/questions/:id -> met à jour la question et remplace ses réponses
app.put('/api/questions/:id', writeLimiter, async (req,res)=>{
  const id = Number(req.params.id);
  const { theme, theme_id, question, answers, section, section_id } = req.body;
  if(!id) return res.status(400).json({ error: 'ID invalide' });
  // Basic payload shape validation
  if((!theme && !theme_id) || !question || !Array.isArray(answers) || answers.length < 1){
    return res.status(400).json({ error: 'Payload invalide: champs manquants' });
  }
  // Validate answers content: non-empty text and at least one correcte
  let hasCorrect = false;
  for(const a of answers){
    if(!a || typeof a.reponse !== 'string' || !a.reponse.trim()) return res.status(400).json({ error: 'Chaque reponse doit avoir un texte non vide' });
    if(a.est_correcte) hasCorrect = true;
  }
  if(!hasCorrect) return res.status(400).json({ error: 'Au moins une reponse correcte requise' });

  const conn = await pool.getConnection();
  try{
  console.debug('PUT /api/questions payload:', req.body);
  await conn.beginTransaction();
    // Resolve theme_id and section_id
    let finalThemeId = theme_id || null;
    if(!finalThemeId && theme){
      const th = await getOrCreateThemeByName(theme, conn);
      finalThemeId = th.id;
    }
    let finalSectionId = section_id || null;
    if(!finalSectionId && section && section !== 'mixte' && finalThemeId){
      const sec = await getOrCreateSectionByName(finalThemeId, section, conn);
      finalSectionId = sec.id;
    }

  // Update using normalized schema only
  await conn.query('UPDATE questions SET theme_id = ?, section_id = ?, question = ? WHERE id = ?', [finalThemeId, finalSectionId, question, id]);
    // Supprimer les réponses existantes et insérer les nouvelles (approche simple)
    await conn.query('DELETE FROM reponses WHERE question_id = ?', [id]);
    const rStmt = 'INSERT INTO reponses (question_id, reponse, est_correcte) VALUES ?';
    const values = answers.map(a => [id, a.reponse, a.est_correcte ? 1 : 0]);
    if(values.length) await conn.query(rStmt, [values]);
    await conn.commit();
    res.json({ ok: true, questionId: id });
  }catch(err){
    await conn.rollback();
    console.error('Error in PUT /api/questions:', err);
    if(process.env.NODE_ENV !== 'production'){
      res.status(500).json({ error: 'Erreur serveur', details: err && (err.message || String(err)) });
    } else {
      res.status(500).json({ error: 'Erreur serveur' });
    }
  }finally{
    conn.release();
  }
});

// POST /api/questions -> ajoute une question + ses reponses
app.post('/api/questions', writeLimiter, async (req,res)=>{
  const { theme, theme_id, question, answers, section, section_id } = req.body;
  if((!theme && !theme_id) || !question || !Array.isArray(answers) || answers.length < 1){
    return res.status(400).json({ error: 'Payload invalide: champs manquants' });
  }
  // Validate answers
  let hasCorrect = false;
  for(const a of answers){
    if(!a || typeof a.reponse !== 'string' || !a.reponse.trim()) return res.status(400).json({ error: 'Chaque reponse doit avoir un texte non vide' });
    if(a.est_correcte) hasCorrect = true;
  }
  if(!hasCorrect) return res.status(400).json({ error: 'Au moins une reponse correcte requise' });

  const conn = await pool.getConnection();
  try{
    console.debug('POST /api/questions payload:', req.body);
    await conn.beginTransaction();
    let finalThemeId = theme_id || null;
    if(!finalThemeId && theme){
      const th = await getOrCreateThemeByName(theme, conn);
      finalThemeId = th.id;
    }
    let finalSectionId = section_id || null;
    if(!finalSectionId && section && section !== 'mixte' && finalThemeId){
      const sec = await getOrCreateSectionByName(finalThemeId, section, conn);
      finalSectionId = sec.id;
    }
  // Insert into normalized schema only
  const [qres] = await conn.query('INSERT INTO questions (theme_id, section_id, question) VALUES (?, ?, ?)', [finalThemeId, finalSectionId, question]);
    const questionId = qres.insertId;
    const rStmt = 'INSERT INTO reponses (question_id, reponse, est_correcte) VALUES ?';
    const values = answers.map(a => [questionId, a.reponse, a.est_correcte ? 1 : 0]);
    if(values.length) await conn.query(rStmt, [values]);
    await conn.commit();
    res.status(201).json({ ok: true, questionId });
  }catch(err){
    await conn.rollback();
    console.error('Error in POST /api/questions:', err);
    if(process.env.NODE_ENV !== 'production'){
      res.status(500).json({ error: 'Erreur serveur', details: err && (err.message || String(err)) });
    } else {
      res.status(500).json({ error: 'Erreur serveur' });
    }
  }finally{
    conn.release();
  }
});

// Themes CRUD
app.get('/api/themes', async (req,res)=>{
  try{ const [rows] = await pool.query('SELECT id,name,slug,description FROM themes ORDER BY name'); res.json(rows); }catch(err){ console.error(err); res.status(500).json({ error: 'Erreur serveur' }); }
});

app.post('/api/themes', writeLimiter, async (req,res)=>{
  const { name, slug, description } = req.body; if(!name) return res.status(400).json({ error: 'name requis' });
  try{ const s = slug || name.toLowerCase().replace(/\s+/g,'-'); const [r] = await pool.query('INSERT INTO themes (name,slug,description) VALUES (?,?,?)',[name,s,description||null]); res.status(201).json({ id: r.insertId, name }); }catch(err){ console.error(err); res.status(500).json({ error: 'Erreur serveur' }); }
});

app.put('/api/themes/:id', writeLimiter, async (req,res)=>{ const id = Number(req.params.id); const { name, description } = req.body; if(!id||!name) return res.status(400).json({ error:'invalid' }); try{ await pool.query('UPDATE themes SET name=?, description=? WHERE id=?',[name,description||null,id]); res.json({ ok:true }); }catch(err){ console.error(err); res.status(500).json({ error:'Erreur serveur' }); } });

app.delete('/api/themes/:id', writeLimiter, async (req,res)=>{ const id = Number(req.params.id); if(!id) return res.status(400).json({ error:'id' }); try{ await pool.query('DELETE FROM themes WHERE id = ?', [id]); res.json({ ok:true }); }catch(err){ console.error(err); res.status(500).json({ error:'Erreur serveur' }); } });

// Sections CRUD
app.get('/api/sections', async (req,res)=>{ const themeId = req.query.theme_id; try{ if(themeId){ const [rows] = await pool.query('SELECT id,name,slug,theme_id FROM sections WHERE theme_id = ? ORDER BY name', [themeId]); res.json(rows); } else { const [rows] = await pool.query('SELECT id,name,slug,theme_id FROM sections ORDER BY name'); res.json(rows); } }catch(err){ console.error(err); res.status(500).json({ error:'Erreur serveur' }); } });

app.post('/api/sections', writeLimiter, async (req,res)=>{ const { theme_id, name } = req.body; if(!name) return res.status(400).json({ error:'name requis' }); try{ const [r] = await pool.query('INSERT INTO sections (theme_id,name,slug) VALUES (?,?,?)',[theme_id||null,name,name.toLowerCase().replace(/\s+/g,'-')]); res.status(201).json({ id: r.insertId, name }); }catch(err){ console.error(err); res.status(500).json({ error:'Erreur serveur' }); } });

// DELETE /api/questions/:id -> supprime une question et ses réponses
app.delete('/api/questions/:id', writeLimiter, async (req,res)=>{
  const id = Number(req.params.id);
  if(!id) return res.status(400).json({ error: 'ID invalide' });
  const conn = await pool.getConnection();
  try{
    await conn.beginTransaction();
    // Delete reponses first (FK constraint)
    await conn.query('DELETE FROM reponses WHERE question_id = ?', [id]);
    // Then delete the question
    const [result] = await conn.query('DELETE FROM questions WHERE id = ?', [id]);
    if(result.affectedRows === 0){
      await conn.rollback();
      return res.status(404).json({ error: 'Question non trouvée' });
    }
    await conn.commit();
    res.json({ ok: true });
  }catch(err){
    await conn.rollback();
    console.error('Error in DELETE /api/questions:', err);
    res.status(500).json({ error: 'Erreur serveur' });
  }finally{
    conn.release();
  }
});


const PORT = process.env.PORT || 3000;
async function startServer(){
  await initDb();
  return new Promise((resolve)=>{
    const srv = app.listen(PORT, ()=>{
      console.log(`Server started on http://localhost:${PORT}`);
      resolve(srv);
    });
  });
}

// If executed directly, start the server
if(require.main === module){
  startServer().catch(err=>{
    console.error('Erreur de connexion à la base de données :', err.message || err);
    process.exit(1);
  });
}

module.exports = { app, startServer };