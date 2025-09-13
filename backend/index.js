const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const fs = require('fs');
const app = express();
const PORT = 4001;

app.use(cors());
app.use(bodyParser.json());

const DATA_FILE = './data.json';

function readData() {
  if (!fs.existsSync(DATA_FILE)) return { sittings: [] };
  return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
}

function writeData(data) {
  const absPath = require('path').resolve(DATA_FILE);
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
  console.log(`[${new Date().toLocaleString()}] data.json updated at: ${absPath}`);
}

// Delete a sitting by id
app.delete('/api/sittings/:id', (req, res) => {
  const data = readData();
  const id = Number(req.params.id);
  const idx = data.sittings.findIndex(s => s.id === id);
  if (idx === -1) return res.status(404).json({ error: 'Not found' });
  data.sittings.splice(idx, 1);
  writeData(data);
  res.json({ success: true });
});

// Edit a sitting by id
app.put('/api/sittings/:id', (req, res) => {
  const data = readData();
  const id = Number(req.params.id);
  const idx = data.sittings.findIndex(s => s.id === id);
  if (idx === -1) return res.status(404).json({ error: 'Not found' });
  data.sittings[idx] = { ...data.sittings[idx], ...req.body, id };
  writeData(data);
  res.json(data.sittings[idx]);

});

// Add a new sitting
app.post('/api/sittings', (req, res) => {
  const data = readData();
  const sitting = req.body;
  sitting.id = Date.now();
  data.sittings.push(sitting);
  writeData(data);
  res.status(201).json(sitting);
});

// Get all sittings
app.get('/api/sittings', (req, res) => {
  const data = readData();
  res.json(data.sittings);
});

// Dashboard: total contribution and sittings per person
app.get('/api/dashboard', (req, res) => {
  const data = readData();
  const dashboard = {};
  data.sittings.forEach(sitting => {
    // Count each unique person in this sitting only once for sittings, but sum all contributions for duplicate names
    const personMap = {};
    sitting.people.forEach((person, idx) => {
      if (!dashboard[person]) dashboard[person] = { totalContribution: 0, sittings: 0 };
      dashboard[person].totalContribution += sitting.contributions[idx] || 0;
      if (!personMap[person]) {
        dashboard[person].sittings += 1;
        personMap[person] = true;
      }
    });
  });
  res.json(dashboard);
});

app.listen(PORT, () => {
  console.log(`Backend running on port ${PORT}`);
});
