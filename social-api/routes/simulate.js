const express = require('express');
const router = express.Router();
const { simulateLikes, simulateComments, simulatePosts, simulateFollows, runFullSimulation } = require('../ai/simulation');

let autoSimulateInterval = null;

router.post('/run', async (req, res) => {
  try {
    const { intensity = 'medium', postCount = 2 } = req.body;

    if (!['low', 'medium', 'high'].includes(intensity)) {
      return res.status(400).json({ error: 'intensity must be low, medium, or high' });
    }

    const results = await runFullSimulation(intensity, postCount);
    res.json({
      message: 'AI simulation completed',
      intensity,
      results,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/likes', async (req, res) => {
  try {
    const { intensity = 'medium' } = req.body;
    const result = await simulateLikes(intensity);
    res.json({ message: 'AI like simulation completed', ...result });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/comments', async (req, res) => {
  try {
    const { intensity = 'medium' } = req.body;
    const result = await simulateComments(intensity);
    res.json({ message: 'AI comment simulation completed', ...result });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/posts', async (req, res) => {
  try {
    const { count = 3 } = req.body;
    const result = await simulatePosts(count);
    res.json({ message: 'AI post simulation completed', ...result });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/follows', async (req, res) => {
  try {
    const result = await simulateFollows();
    res.json({ message: 'AI follow simulation completed', ...result });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/auto/start', async (req, res) => {
  try {
    const { intervalMinutes = 5, intensity = 'low' } = req.body;

    if (autoSimulateInterval) {
      return res.status(409).json({ error: 'Auto-simulation is already running', running: true });
    }

    const ms = intervalMinutes * 60 * 1000;
    autoSimulateInterval = setInterval(async () => {
      try {
        await runFullSimulation(intensity, 1);
        console.log(`[AI Simulation] Auto-cycle completed at ${new Date().toISOString()}`);
      } catch (err) {
        console.error('[AI Simulation] Auto-cycle error:', err.message);
      }
    }, ms);

    res.json({
      message: `Auto-simulation started. Running every ${intervalMinutes} minutes with ${intensity} intensity.`,
      intervalMinutes,
      intensity,
      running: true,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/auto/stop', (req, res) => {
  if (!autoSimulateInterval) {
    return res.status(404).json({ error: 'No auto-simulation is running', running: false });
  }
  clearInterval(autoSimulateInterval);
  autoSimulateInterval = null;
  res.json({ message: 'Auto-simulation stopped', running: false });
});

router.get('/auto/status', (req, res) => {
  res.json({ running: !!autoSimulateInterval });
});

module.exports = router;
