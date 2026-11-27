const crypto = require("crypto");

const { publicKey, privateKey } =
    crypto.generateKeyPairSync("rsa", {
        modulusLength: 2048
    });

const message = "Hello Bob";

const encrypted = crypto.publicEncrypt(
    publicKey,
    Buffer.from(message)
);

const decrypted = crypto.privateDecrypt(
    privateKey,
    encrypted
);

console.log("Encrypted:", encrypted.toString("hex"));
console.log("Decrypted:", decrypted.toString("utf8"));