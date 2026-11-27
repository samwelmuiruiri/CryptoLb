const crypto = require("crypto");
const express = require("express");
const cors = require("cors");

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

const { publicKey, privateKey } = crypto.generateKeyPairSync("rsa", {
    modulusLength: 2048
});

app.get("/", (req, res) => {
    res.json({ status: "ok", message: "CryptoLab backend is running" });
});

app.post("/api/encrypt-decrypt", (req, res) => {
    const message = (req.body && req.body.message) || "Hello Bob";
    const encrypted = crypto.publicEncrypt(publicKey, Buffer.from(message));
    const decrypted = crypto.privateDecrypt(privateKey, encrypted);

    res.json({
        original: message,
        encrypted: encrypted.toString("hex"),
        decrypted: decrypted.toString("utf8")
    });
});

app.listen(PORT, () => {
    console.log(`Server listening on port ${PORT}`);
});