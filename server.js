import express from "express";
import multer from "multer";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3100;

const uploadDir = path.join(__dirname, "public", "uploads");
const tempDir = path.join(uploadDir, "tmp");

if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });
if (!fs.existsSync(tempDir)) fs.mkdirSync(tempDir, { recursive: true });

const metaFile = path.join(uploadDir, "meta.json");
if (!fs.existsSync(metaFile)) fs.writeFileSync(metaFile, JSON.stringify({}));

app.use(express.static(path.join(__dirname, "public")));
app.use(express.json());

// Multer setup
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, tempDir),
  filename: (req, file, cb) => cb(null, Date.now() + "-" + file.originalname),
});
const upload = multer({ storage });

// Upload route (temporary)
app.post("/upload", upload.single("anyfile"), (req, res) => {
  if (!req.file) return res.status(400).json({ success: false });

  const tempPath = req.file.path;
  const finalPath = path.join(uploadDir, req.file.filename);

  // Move file to final folder after upload completes
  fs.rename(tempPath, finalPath, (err) => {
    if (err) return res.status(500).json({ success: false, message: "Move failed" });

    // Update metadata
    const meta = JSON.parse(fs.readFileSync(metaFile, "utf8"));
    const now = new Date();
    meta[req.file.filename] = { uploader: req.body.uploader || "Anonymous", datetime: now.toISOString() };
    fs.writeFileSync(metaFile, JSON.stringify(meta, null, 2));

    res.json({ success: true, filename: req.file.filename });
  });
});

// Return files
app.get("/files", (req, res) => {
  const meta = JSON.parse(fs.readFileSync(metaFile, "utf8"));
  const files = fs.readdirSync(uploadDir)
    .filter(f => f !== "meta.json" && f !== "tmp")
    .map(f => ({ 
      url: `/uploads/${encodeURIComponent(f)}`,
      name: f,
      uploader: meta[f]?.uploader || "Anonymous",
      datetime: meta[f]?.datetime || ""
    }));
  res.json(files);
});

// Delete file
app.delete("/delete", (req, res) => {
  try {
    const file = decodeURIComponent(req.query.file || "");
    const safeName = path.basename(file);
    const filePath = path.join(uploadDir, safeName);

    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);

    const meta = JSON.parse(fs.readFileSync(metaFile, "utf8"));
    delete meta[safeName];
    fs.writeFileSync(metaFile, JSON.stringify(meta, null, 2));

    return res.json({ success: true });
  } catch {
    res.status(500).json({ success: false, message: "Delete failed" });
  }
});

// Download file
app.get("/download/:filename", (req, res) => {
  const filePath = path.join(uploadDir, req.params.filename);
  if (fs.existsSync(filePath)) res.download(filePath);
  else res.status(404).send("File not found");
});

app.listen(PORT, () => console.log(`✅ Server running at http://localhost:${PORT}`));
