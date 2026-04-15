const express = require('express');
const multer = require('multer');
const pdfParseModule = require('pdf-parse');
const pdfParse = typeof pdfParseModule === 'function' ? pdfParseModule : (pdfParseModule.PDFParse || pdfParseModule.default);
const mammoth = require('mammoth');
const jwt = require('jsonwebtoken');
const Summary = require('../models/Summary');

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage() });

let openai;
if (process.env.OPENAI_API_KEY) {
  const { OpenAI } = require('openai');
  openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
}

const authMiddleware = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'Unauthorized' });
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'secret');
    req.userId = decoded.userId;
    next();
  } catch (err) {
    res.status(401).json({ error: 'Invalid token' });
  }
};

const getSummaryBackup = (text) => {
  const sentences = text.match(/[^.!?]+[.!?]+/g) || [text];
  return "MOCK SUMMARY: " + sentences.slice(0, 3).join(' ').trim();
};

router.post('/', authMiddleware, upload.single('document'), async (req, res) => {
  try {
    let text = req.body.text || '';
    let originalFilename = 'Text Input';

    if (req.file) {
      originalFilename = req.file.originalname;
      const ext = originalFilename.split('.').pop().toLowerCase();
      if (ext === 'pdf') {
        const pdfData = await pdfParse(req.file.buffer);
        text = pdfData.text;
      } else if (ext === 'docx') {
        const docxData = await mammoth.extractRawText({ buffer: req.file.buffer });
        text = docxData.value;
      } else {
        return res.status(400).json({ error: 'Unsupported file type.' });
      }
    }

    if (!text.trim()) return res.status(400).json({ error: 'No text found.' });

    let summaryText = '';
    if (openai) {
      const response = await openai.chat.completions.create({
        model: 'gpt-3.5-turbo',
        messages: [
          { role: 'system', content: 'You are a document summarizer. Provide a concise summary.' },
          { role: 'user', content: text.substring(0, 5000) }
        ]
      });
      summaryText = response.choices[0].message.content;
    } else {
      summaryText = getSummaryBackup(text);
    }

    const summary = new Summary({
      userId: req.userId,
      originalFilename,
      originalText: text.substring(0, 500),
      summaryText
    });
    await summary.save();

    res.json(summary);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Summarization failed', details: err.message });
  }
});

router.get('/', authMiddleware, async (req, res) => {
  try {
    const summaries = await Summary.find({ userId: req.userId }).sort({ createdAt: -1 });
    res.json(summaries);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
