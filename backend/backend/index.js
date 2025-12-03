import express from "express";
import cors from "cors";
import path from "path";
import { fileURLToPath } from "url";
import fs from "fs-extra";
import { v4 as uuidv4 } from "uuid";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(cors());
app.use(express.json());

const DATA_FILE = path.join(__dirname, "data", "polls.json");

// ensure data folder
await fs.ensureDir(path.join(__dirname, "data"));
if (!await fs.pathExists(DATA_FILE)) {
  await fs.writeJson(DATA_FILE, { polls: [] }, { spaces: 2 });
}

function readData() {
  return fs.readJson(DATA_FILE);
}
function writeData(data) {
  return fs.writeJson(DATA_FILE, data, { spaces: 2 });
}

// get all polls
app.get("/api/polls", async (req, res) => {
  const data = await readData();
  res.json(data.polls);
});

// get poll by id
app.get("/api/polls/:id", async (req, res) => {
  const id = req.params.id;
  const data = await readData();
  const poll = data.polls.find(p => p.id === id);
  if (!poll) return res.status(404).json({ error: "Not found" });
  res.json(poll);
});

// create poll
app.post("/api/polls", async (req, res) => {
  const { title, options } = req.body;
  if (!title || !Array.isArray(options) || options.length < 2) {
    return res.status(400).json({ error: "Invalid payload" });
  }
  const data = await readData();
  const poll = {
    id: uuidv4(),
    title,
    options: options.map((opt, i) => ({ id: String(i+1), text: opt, votes: 0 })),
    createdAt: new Date().toISOString()
  };
  data.polls.push(poll);
  await writeData(data);
  res.status(201).json(poll);
});

// vote
app.post("/api/polls/:id/vote", async (req, res) => {
  const id = req.params.id;
  const { optionId } = req.body;
  const data = await readData();
  const poll = data.polls.find(p => p.id === id);
  if (!poll) return res.status(404).json({ error: "Poll not found" });
  const opt = poll.options.find(o => o.id === optionId);
  if (!opt) return res.status(400).json({ error: "Option not found" });
  opt.votes += 1;
  await writeData(data);
  res.json({ success: true, poll });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Backend running on http://localhost:${PORT}`));
