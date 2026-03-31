import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";
import fs from "fs";
import cors from "cors";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DB_FILE = path.join(__dirname, "links_db.json");

// Simple file-based DB
function readDb() {
  if (!fs.existsSync(DB_FILE)) return {};
  try {
    return JSON.parse(fs.readFileSync(DB_FILE, "utf-8"));
  } catch {
    return {};
  }
}

function writeDb(data: any) {
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(cors());
  app.use(express.json({ limit: "10mb" }));

  // API to save a link-image pair
  app.post("/api/links", (req, res) => {
    const { id, originalUrl, imageUrl, title, description } = req.body;
    if (!id || !originalUrl) return res.status(400).json({ error: "Missing data" });

    const db = readDb();
    db[id] = { originalUrl, imageUrl, title, description, createdAt: new Date().toISOString() };
    writeDb(db);

    res.json({ success: true, id });
  });

  // Redirect route with OpenGraph tags
  app.get("/l/:id", (req, res) => {
    const { id } = req.params;
    const db = readDb();
    const linkData = db[id];

    if (!linkData) {
      return res.status(404).send("Link not found");
    }

    // Generate HTML with OpenGraph tags
    const html = `
<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${linkData.title || "رابط مدمج"}</title>
    
    <!-- OpenGraph Meta Tags -->
    <meta property="og:title" content="${linkData.title || "رابط مدمج"}">
    <meta property="og:description" content="${linkData.description || "اضغط لمشاهدة الرابط"}">
    <meta property="og:image" content="${linkData.imageUrl || ""}">
    <meta property="og:url" content="${process.env.APP_URL}/l/${id}">
    <meta property="og:type" content="website">
    
    <!-- Twitter Card Meta Tags -->
    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:title" content="${linkData.title || "رابط مدمج"}">
    <meta name="twitter:description" content="${linkData.description || "اضغط لمشاهدة الرابط"}">
    <meta name="twitter:image" content="${linkData.imageUrl || ""}">

    <style>
        body { 
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; 
            display: flex; 
            align-items: center; 
            justify-content: center; 
            height: 100vh; 
            margin: 0; 
            background: #0f172a; 
            color: #f8fafc;
            overflow: hidden;
        }
        .bg-glow {
            position: fixed;
            top: 0; left: 0; right: 0; bottom: 0;
            background: radial-gradient(circle at 50% 50%, #4f46e520 0%, transparent 70%);
            z-index: -1;
        }
        .card { 
            background: rgba(30, 41, 59, 0.7); 
            backdrop-filter: blur(12px);
            padding: 2.5rem; 
            border-radius: 24px; 
            box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.5); 
            text-align: center; 
            max-width: 400px; 
            width: 90%; 
            border: 1px solid rgba(255, 255, 255, 0.1);
        }
        img { 
            max-width: 100%; 
            border-radius: 16px; 
            margin-bottom: 1.5rem; 
            box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.3);
        }
        h2 { margin: 0 0 0.5rem 0; font-weight: 800; }
        p { color: #94a3b8; font-size: 0.9rem; margin-bottom: 1.5rem; }
        .btn { 
            display: inline-block; 
            padding: 12px 24px; 
            background: linear-gradient(to right, #4f46e5, #7c3aed); 
            color: white; 
            text-decoration: none; 
            border-radius: 12px; 
            font-weight: bold;
            transition: transform 0.2s;
        }
        .btn:active { transform: scale(0.95); }
        .loader {
            width: 20px;
            height: 20px;
            border: 2px solid rgba(255,255,255,0.3);
            border-top-color: #fff;
            border-radius: 50%;
            animation: spin 0.8s linear infinite;
            display: inline-block;
            vertical-align: middle;
            margin-left: 8px;
        }
        @keyframes spin { to { transform: rotate(360deg); } }
    </style>
</head>
<body>
    <div class="bg-glow"></div>
    <div class="card">
        ${linkData.imageUrl ? `<img src="${linkData.imageUrl}" alt="Preview">` : ""}
        <h2>${linkData.title || "جاري التحويل..."}</h2>
        <p>${linkData.description || "سيتم تحويلك إلى الرابط الأصلي خلال ثوانٍ..."}</p>
        <a href="${linkData.originalUrl}" class="btn">
            <span class="loader"></span>
            اضغط هنا للتحويل الفوري
        </a>
    </div>
    <script>
        setTimeout(() => {
            window.location.href = "${linkData.originalUrl}";
        }, 2000);
    </script>
</body>
</html>
    `;
    res.send(html);
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
