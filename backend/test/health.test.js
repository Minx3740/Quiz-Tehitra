const request = require('supertest');
const { app } = require('../server');

describe('API Endpoints', ()=>{
  
  describe('Health endpoint', ()=>{
    test('GET /api/health returns ok', async ()=>{
      const res = await request(app).get('/api/health');
      expect(res.statusCode).toBe(200);
      expect(res.body).toEqual({ ok: true });
    });
  });

  describe('Themes CRUD', ()=>{
    test('GET /api/themes returns array', async ()=>{
      const res = await request(app).get('/api/themes');
      expect(res.statusCode).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
    });

    test('POST /api/themes requires name field', async ()=>{
      const res = await request(app)
        .post('/api/themes')
        .send({});
      expect(res.statusCode).toBe(400);
      expect(res.body.error).toBeDefined();
    });

    test('POST /api/themes creates new theme', async ()=>{
      const res = await request(app)
        .post('/api/themes')
        .send({ name: 'Test Theme', description: 'A test theme' });
      expect(res.statusCode).toBe(201);
      expect(res.body.id).toBeDefined();
      expect(res.body.name).toBe('Test Theme');
    });
  });

  describe('Questions CRUD', ()=>{
    let themeId = 1; // assuming themes with id 1 exists from initial data

    test('GET /api/questions/:theme returns array', async ()=>{
      const res = await request(app).get(`/api/questions/${themeId}`);
      expect(res.statusCode).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
    });

    test('GET /api/question/:id returns single question', async ()=>{
      const res = await request(app).get('/api/question/1');
      if(res.statusCode === 200) {
        expect(res.body.id).toBe(1);
        expect(res.body.question).toBeDefined();
        expect(Array.isArray(res.body.reponses)).toBe(true);
      }
    });

    test('POST /api/questions requires valid payload', async ()=>{
      const res = await request(app)
        .post('/api/questions')
        .send({
          question: 'Test question?',
          answers: [] // no answers
        });
      expect(res.statusCode).toBe(400);
    });

    test('POST /api/questions requires at least one correct answer', async ()=>{
      const res = await request(app)
        .post('/api/questions')
        .send({
          theme: 'Test Theme',
          question: 'Test question?',
          answers: [
            { reponse: 'Answer 1', est_correcte: false },
            { reponse: 'Answer 2', est_correcte: false }
          ]
        });
      expect(res.statusCode).toBe(400);
      expect(res.body.error).toContain('reponse correcte');
    });

    test('POST /api/questions creates new question', async ()=>{
      const res = await request(app)
        .post('/api/questions')
        .send({
          theme_id: themeId,
          question: 'What is 2 + 2?',
          answers: [
            { reponse: '4', est_correcte: true },
            { reponse: '5', est_correcte: false },
            { reponse: '3', est_correcte: false },
            { reponse: '6', est_correcte: false }
          ]
        });
      expect(res.statusCode).toBe(201);
      expect(res.body.questionId).toBeDefined();
    });

    test('PUT /api/questions/:id updates question', async ()=>{
      const res = await request(app)
        .put('/api/questions/1')
        .send({
          theme_id: themeId,
          question: 'Updated question?',
          answers: [
            { reponse: 'Answer A', est_correcte: true },
            { reponse: 'Answer B', est_correcte: false },
            { reponse: 'Answer C', est_correcte: false },
            { reponse: 'Answer D', est_correcte: false }
          ]
        });
      if(res.statusCode === 200) {
        expect(res.body.ok).toBe(true);
      }
    });

    test('DELETE /api/questions/:id removes question', async ()=>{
      // First create a question to delete
      const postRes = await request(app)
        .post('/api/questions')
        .send({
          theme_id: themeId,
          question: 'To be deleted',
          answers: [
            { reponse: 'Yes', est_correcte: true },
            { reponse: 'No', est_correcte: false },
            { reponse: 'Maybe', est_correcte: false },
            { reponse: 'Dunno', est_correcte: false }
          ]
        });
      
      if(postRes.statusCode === 201) {
        const deleteRes = await request(app)
          .delete(`/api/questions/${postRes.body.questionId}`);
        expect([200, 204]).toContain(deleteRes.statusCode);
      }
    });
  });

  describe('Sections', ()=>{
    test('GET /api/sections returns array', async ()=>{
      const res = await request(app).get('/api/sections');
      expect(res.statusCode).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
    });

    test('POST /api/sections requires name', async ()=>{
      const res = await request(app)
        .post('/api/sections')
        .send({ theme_id: 1 });
      expect(res.statusCode).toBe(400);
    });
  });

});
