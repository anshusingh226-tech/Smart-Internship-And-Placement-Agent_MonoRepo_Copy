const express = require('express');
const router = express.Router();
const axios = require('axios');
const FormData = require('form-data');
const { verifyToken } = require('../middleware/authMiddleware');
const multer = require('multer');
const fs = require('fs');
require('dotenv').config();

const PYTHON_API_URL = process.env.PYTHON_API_URL || 'http://localhost:8000';

const upload = multer({ dest: 'temp_uploads/' });

router.post('/upload', verifyToken, upload.fields([
    { name: 'resume', maxCount: 1 },
    { name: 'jd', maxCount: 1 }
]), async (req, res) => {
    try {
        if (!req.files || !req.files.resume || !req.files.jd) {
            return res.status(400).json({
                message: 'Both resume and job description files are required'
            });
        }

        const resumeFile = req.files.resume[0];
        const jdFile = req.files.jd[0];

        const formData = new FormData();
        formData.append('resume', fs.createReadStream(resumeFile.path), {
            filename: resumeFile.originalname,
            contentType: resumeFile.mimetype
        });
        formData.append('jd', fs.createReadStream(jdFile.path), {
            filename: jdFile.originalname,
            contentType: jdFile.mimetype
        });

        const token = req.headers.authorization;

        const response = await axios.post(
            `${PYTHON_API_URL}/upload`,
            formData,
            {
                headers: {
                    ...formData.getHeaders(),
                    'Authorization': token
                }
            }
        );

        fs.unlinkSync(resumeFile.path);
        fs.unlinkSync(jdFile.path);

        res.json(response.data);
    } catch (error) {
        console.error('Error uploading documents:', error.response?.data || error.message);
        
        if (req.files) {
            if (req.files.resume) fs.unlinkSync(req.files.resume[0].path);
            if (req.files.jd) fs.unlinkSync(req.files.jd[0].path);
        }

        res.status(error.response?.status || 500).json({
            message: error.response?.data?.detail || 'Failed to upload documents'
        });
    }
});

router.post('/match', verifyToken, async (req, res) => {
    try {
        const { resume_path, jd_path } = req.body;

        if (!resume_path || !jd_path) {
            return res.status(400).json({
                message: 'Resume path and JD path are required'
            });
        }

        const response = await axios.post(
            `${PYTHON_API_URL}/match`,
            { resume_path, jd_path },
            {
                headers: {
                    'Authorization': req.headers.authorization,
                    'Content-Type': 'application/json'
                }
            }
        );

        res.json(response.data);
    } catch (error) {
        console.error('Error matching documents:', error.response?.data || error.message);
        res.status(error.response?.status || 500).json({
            message: error.response?.data?.detail || 'Failed to match documents'
        });
    }
});

router.get('/', verifyToken, async (req, res) => {
    try {
        const { document_type } = req.query;

        const url = document_type 
            ? `${PYTHON_API_URL}/documents?document_type=${document_type}`
            : `${PYTHON_API_URL}/documents`;

        const response = await axios.get(url, {
            headers: {
                'Authorization': req.headers.authorization
            }
        });

        res.json(response.data);
    } catch (error) {
        console.error('Error fetching documents:', error.response?.data || error.message);
        res.status(error.response?.status || 500).json({
            message: error.response?.data?.detail || 'Failed to fetch documents'
        });
    }
});

module.exports = router;