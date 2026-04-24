const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const { processHierarchies } = require("./hierarchyService");

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT || 5000);

app.use(cors());
app.use(express.json());

app.get("/health", (_req, res) => {
  res.json({ ok: true });
});

app.post("/bfhl", (req, res) => {
  const { data } = req.body || {};

  if (!Array.isArray(data)) {
    return res.status(400).json({
      error: "Request body must include a 'data' array."
    });
  }

  const result = processHierarchies(data);

  return res.status(200).json({
    user_id: process.env.USER_ID || "johndoe_17091999",
    email_id: process.env.EMAIL_ID || "john.doe@college.edu",
    college_roll_number: process.env.COLLEGE_ROLL_NUMBER || "21CS1001",
    ...result
  });
});

app.use((_req, res) => {
  res.status(404).json({ error: "Route not found" });
});

app.listen(PORT, () => {
  console.log(`Backend running at http://localhost:${PORT}`);
});
