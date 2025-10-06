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
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const metaFile = path.join(uploadDir, "meta.json");
if (!fs.existsSync(metaFile)) fs.writeFileSync(metaFile, JSON.stringify({}));

app.use(express.static(path.join(__dirname, "public")));
app.use(express.json());

// Multer setup
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => cb(null, Date.now() + "-" + file.originalname),
});
const upload = multer({ storage });

// Upload files with uploader name
app.post("/upload", upload.any(), (req, res) => {
  const uploader = req.body.uploader || "Anonymous";
  const meta = JSON.parse(fs.readFileSync(metaFile, "utf8"));

  const now = new Date();
  const dateTime = now.toISOString(); // e.g., 2025-10-06T09:24:00.000Z

  req.files.forEach(f => {
    meta[f.filename] = {
      uploader: uploader,
      datetime: dateTime
    };
  });

  fs.writeFileSync(metaFile, JSON.stringify(meta, null, 2));
  res.json({ success: true });
});


// Return files with uploader
app.get("/files", (req, res) => {
  const meta = JSON.parse(fs.readFileSync(metaFile, "utf8"));
  const files = fs.readdirSync(uploadDir)
    .filter(f => f !== "meta.json")
    .map(f => {
      const m = meta[f] || { uploader: "Anonymous", datetime: "" };
      return { 
        url: `/uploads/${encodeURIComponent(f)}`,
        name: f,
        uploader: m.uploader,
        datetime: m.datetime
      };
    });
  res.json(files);
});


// Delete file
app.delete("/delete", (req, res) => {
  try {
    const file = decodeURIComponent(req.query.file || "");
    const safeName = path.basename(file);
    const filePath = path.join(uploadDir, safeName);

    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);

      const meta = JSON.parse(fs.readFileSync(metaFile, "utf8"));
      delete meta[safeName];
      fs.writeFileSync(metaFile, JSON.stringify(meta, null, 2));

      return res.json({ success: true });
    }

    res.status(404).json({ success: false, message: "File not found" });
  } catch (err) {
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
