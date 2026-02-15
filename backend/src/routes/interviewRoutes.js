const express = require('express');
const router = express.Router();
const axios = require('axios');
const { verifyToken } = require('../middleware/authMiddleware');
require('dotenv').config();

const PYTHON_API_URL = process.env.PYTHON_API_URL || 'http://localhost:8000';

const forwardAuth = (req, res, next) => {
    req.pythonHeaders = {
        'Authorization': req.headers.authorization,
        'Content-Type': 'application/json'
    };
    next();
};

router.post('/start', verifyToken, forwardAuth, async (req, res) => {
    try {
        const { role, skill_gaps } = req.body;

        if (!role || !skill_gaps || !Array.isArray(skill_gaps)) {
            return res.status(400).json({
                message: 'Role and skill_gaps (array) are required'
            });
        }

        const response = await axios.post(
            `${PYTHON_API_URL}/interview/start`,
            { role, skill_gaps },
            { headers: req.pythonHeaders }
        );

        res.json(response.data);
    } catch (error) {
        console.error('Error starting interview session:', error.response?.data || error.message);
        res.status(error.response?.status || 500).json({
            message: error.response?.data?.detail || 'Failed to start interview session'
        });
    }
});

router.post('/question', verifyToken, forwardAuth, async (req, res) => {
    try {
        const { role, skill_gaps, session_id } = req.body;

        if (!role || !skill_gaps || !Array.isArray(skill_gaps)) {
            return res.status(400).json({
                message: 'Role and skill_gaps (array) are required'
            });
        }

        const response = await axios.post(
            `${PYTHON_API_URL}/interview/question`,
            { role, skill_gaps, session_id },
            { headers: req.pythonHeaders }
        );

        res.json(response.data);
    } catch (error) {
        console.error('Error generating question:', error.response?.data || error.message);
        res.status(error.response?.status || 500).json({
            message: error.response?.data?.detail || 'Failed to generate question'
        });
    }
});

router.post('/evaluate', verifyToken, forwardAuth, async (req, res) => {
    try {
        const { session_id, question, answer } = req.body;

        if (!session_id || !question || !answer) {
            return res.status(400).json({
                message: 'Session ID, question, and answer are required'
            });
        }

        const response = await axios.post(
            `${PYTHON_API_URL}/interview/evaluate`,
            { session_id, question, answer },
            { headers: req.pythonHeaders }
        );

        res.json(response.data);
    } catch (error) {
        console.error('Error evaluating answer:', error.response?.data || error.message);
        res.status(error.response?.status || 500).json({
            message: error.response?.data?.detail || 'Failed to evaluate answer'
        });
    }
});

router.post('/end', verifyToken, forwardAuth, async (req, res) => {
    try {
        const { session_id } = req.body;

        if (!session_id) {
            return res.status(400).json({
                message: 'Session ID is required'
            });
        }

        const response = await axios.post(
            `${PYTHON_API_URL}/interview/end`,
            { session_id },
            { headers: req.pythonHeaders }
        );

        res.json(response.data);
    } catch (error) {
        console.error('Error ending session:', error.response?.data || error.message);
        res.status(error.response?.status || 500).json({
            message: error.response?.data?.detail || 'Failed to end session'
        });
    }
});

router.get('/session/:session_id', verifyToken, forwardAuth, async (req, res) => {
    try {
        const { session_id } = req.params;

        const response = await axios.get(
            `${PYTHON_API_URL}/interview/session/${session_id}`,
            { headers: req.pythonHeaders }
        );

        res.json(response.data);
    } catch (error) {
        console.error('Error fetching session:', error.response?.data || error.message);
        res.status(error.response?.status || 500).json({
            message: error.response?.data?.detail || 'Failed to fetch session'
        });
    }
});

router.get('/sessions', verifyToken, forwardAuth, async (req, res) => {
    try {
        const { status } = req.query;

        const url = status 
            ? `${PYTHON_API_URL}/interview/sessions?status=${status}`
            : `${PYTHON_API_URL}/interview/sessions`;

        const response = await axios.get(url, { headers: req.pythonHeaders });

        res.json(response.data);
    } catch (error) {
        console.error('Error fetching sessions:', error.response?.data || error.message);
        res.status(error.response?.status || 500).json({
            message: error.response?.data?.detail || 'Failed to fetch sessions'
        });
    }
});

router.get('/progress', verifyToken, forwardAuth, async (req, res) => {
    try {
        const response = await axios.get(
            `${PYTHON_API_URL}/progress`,
            { headers: req.pythonHeaders }
        );

        res.json(response.data);
    } catch (error) {
        console.error('Error fetching progress:', error.response?.data || error.message);
        res.status(error.response?.status || 500).json({
            message: error.response?.data?.detail || 'Failed to fetch progress'
        });
    }
});

module.exports = router;