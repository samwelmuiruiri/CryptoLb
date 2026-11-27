
import { useEffect, useState } from "react";
import "./App.css";

const ITERATIONS = 310000;
const SALT_LENGTH = 16;
const IV_LENGTH = 12;

function toHex(buffer) {
  return Array.from(new Uint8Array(buffer))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

function fromHex(hex) {
  const clean = hex.replace(/\s+/g, "");

  if (!clean || clean.length % 2 !== 0 || !/^[0-9a-f]+$/i.test(clean)) {
    throw new Error("Enter valid hexadecimal data.");
  }

  const bytes = new Uint8Array(clean.length / 2);

  for (let i = 0; i < clean.length; i += 2) {
    bytes[i / 2] = parseInt(clean.slice(i, i + 2), 16);
  }

  return bytes;
}

function randomBytes(length) {
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  return bytes;
}

async function deriveKey(password, salt) {
  const passwordKey = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveKey"]
  );

  return crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      salt,
      iterations: ITERATIONS,
      hash: "SHA-256",
    },
    passwordKey,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
}

async function encryptMessage(message, password) {
  if (!message.trim()) throw new Error("Enter a message first.");
  if (!password) throw new Error("Enter an encryption password.");

  const salt = randomBytes(SALT_LENGTH);
  const iv = randomBytes(IV_LENGTH);
  const key = await deriveKey(password, salt);

  const encrypted = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    key,
    new TextEncoder().encode(message)
  );

  const combined = new Uint8Array(
    SALT_LENGTH + IV_LENGTH + encrypted.byteLength
  );

  combined.set(salt, 0);
  combined.set(iv, SALT_LENGTH);
  combined.set(new Uint8Array(encrypted), SALT_LENGTH + IV_LENGTH);

  return toHex(combined);
}

async function decryptMessage(hex, password) {
  if (!hex.trim()) throw new Error("Paste the encrypted data first.");
  if (!password) throw new Error("Enter the original password.");

  const bytes = fromHex(hex);

  if (bytes.length <= SALT_LENGTH + IV_LENGTH + 16) {
    throw new Error("The encrypted data is incomplete.");
  }

  const salt = bytes.slice(0, SALT_LENGTH);
  const iv = bytes.slice(SALT_LENGTH, SALT_LENGTH + IV_LENGTH);
  const ciphertext = bytes.slice(SALT_LENGTH + IV_LENGTH);

  const key = await deriveKey(password, salt);

  try {
    const decrypted = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv },
      key,
      ciphertext
    );

    return new TextDecoder().decode(decrypted);
  } catch {
    throw new Error("Decryption failed. Check your password and data.");
  }
}

function App() {
  const [theme, setTheme] = useState("light");
  const [layoutSize, setLayoutSize] = useState("standard");
  const [activeTab, setActiveTab] = useState("encrypt");

  const [message, setMessage] = useState("");
  const [password, setPassword] = useState("");
  const [encryptedText, setEncryptedText] = useState("");
  const [decryptedText, setDecryptedText] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);

  const runEncryption = async () => {
    setError("");
    setNotice("");
    setEncryptedText("");

    try {
      setLoading(true);
      const result = await encryptMessage(message, password);
      setEncryptedText(result);
      setNotice("Message encrypted successfully.");
    } catch (err) {
      setError(err.message || "Encryption failed.");
    } finally {
      setLoading(false);
    }
  };

  const runDecryption = async () => {
    setError("");
    setNotice("");
    setDecryptedText("");

    try {
      setLoading(true);
      const result = await decryptMessage(encryptedText, password);
      setDecryptedText(result);
      setNotice("Message decrypted successfully.");
    } catch (err) {
      setError(err.message || "Decryption failed.");
    } finally {
      setLoading(false);
    }
  };

  const copyText = async (value) => {
    if (!value) return;

    try {
      await navigator.clipboard.writeText(value);
      setError("");
      setNotice("Copied to clipboard.");
    } catch {
      setError("Copy was unavailable. Select the text and copy it manually.");
    }
  };

  const clearAll = () => {
    setMessage("");
    setPassword("");
    setEncryptedText("");
    setDecryptedText("");
    setError("");
    setNotice("");
  };

  const changeTab = (tab) => {
    setActiveTab(tab);
    setError("");
    setNotice("");
  };

  const byteCount = Math.floor(encryptedText.length / 2);

  return (
    <main className={`app-shell size-${layoutSize}`}>
      <header className="topbar">
        <a className="brand" href="#home" aria-label="CryptoLab home">
          <span className="brand-mark">C</span>
          <span className="brand-copy">
            <strong>CryptoLab</strong>
            <small>Cryptography workspace</small>
          </span>
        </a>

        <div className="topbar-actions">
          <span className="security-label">
            <span className="live-dot" />
            AES-256-GCM
          </span>

          <button
            className="icon-button theme-button"
            onClick={() => setTheme(theme === "light" ? "dark" : "light")}
            type="button"
          >
            {theme === "light" ? "☾ Dark" : "☀ Light"}
          </button>
        </div>
      </header>

      <section className="intro" id="home">
        <div className="intro-copy">
          <span className="overline">LEARN • ENCRYPT • DECRYPT</span>
          <h1>Your messages.<br /><span>Your protection.</span></h1>
          <p>
            Explore modern encryption by turning ordinary messages into
            protected hexadecimal data, then decrypting them with your password.
          </p>
        </div>

        <div className="intro-card">
          <div className="intro-card-icon">⌘</div>
          <div>
            <strong>Private by design</strong>
            <p>Encryption runs locally in your browser.</p>
          </div>
        </div>
      </section>

      <section className="workspace">
        <div className="workspace-heading">
          <div>
            <span className="overline">WORKSPACE</span>
            <h2>Message encryption</h2>
            <p>Choose an operation and work with your message.</p>
          </div>

          <label className="size-control">
            <span>Workspace size</span>
            <select
              value={layoutSize}
              onChange={(event) => setLayoutSize(event.target.value)}
              aria-label="Workspace size"
            >
              <option value="compact">Compact</option>
              <option value="standard">Standard</option>
              <option value="wide">Wide</option>
            </select>
          </label>
        </div>

        <div className="tool-card">
          <div className="tab-bar" role="tablist" aria-label="Encryption mode">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "encrypt"}
              className={activeTab === "encrypt" ? "tab active" : "tab"}
              onClick={() => changeTab("encrypt")}
            >
              <span className="tab-icon">↗</span>
              Encrypt
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "decrypt"}
              className={activeTab === "decrypt" ? "tab active" : "tab"}
              onClick={() => changeTab("decrypt")}
            >
              <span className="tab-icon">↙</span>
              Decrypt
            </button>
          </div>

          {activeTab === "encrypt" ? (
            <div className="tool-body">
              <div className="operation-title">
                <div>
                  <span className="operation-number">01 / ENCRYPTION</span>
                  <h3>Protect a message</h3>
                  <p>Enter the text and create a password for encryption.</p>
                </div>
                <span className="operation-symbol">🔒</span>
              </div>

              <div className="field">
                <div className="field-heading">
                  <label htmlFor="message">Original message</label>
                  <span>{message.length} characters</span>
                </div>

                <textarea
                  id="message"
                  value={message}
                  onChange={(event) => setMessage(event.target.value)}
                  placeholder="Type your message here..."
                  rows={6}
                />
              </div>

              <div className="field">
                <label htmlFor="password">Encryption password</label>
                <input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Create a strong password"
                  autoComplete="new-password"
                />
                <small>Use a password you can safely remember.</small>
              </div>

              <div className="button-row">
                <button
                  type="button"
                  className="primary-button"
                  onClick={runEncryption}
                  disabled={loading}
                >
                  {loading ? "Encrypting..." : "Encrypt message"}
                  <span>→</span>
                </button>
                <button type="button" className="secondary-button" onClick={clearAll}>
                  Clear
                </button>
              </div>

              {encryptedText && (
                <div className="result-panel">
                  <div className="result-heading">
                    <div>
                      <span className="result-kicker">ENCRYPTION RESULT</span>
                      <h3>Encrypted output</h3>
                    </div>
                    <button
                      type="button"
                      className="copy-button"
                      onClick={() => copyText(encryptedText)}
                    >
                      Copy output
                    </button>
                  </div>

                  <textarea
                    className="hex-output"
                    value={encryptedText}
                    readOnly
                    rows={8}
                    aria-label="Encrypted hexadecimal output"
                  />

                  <div className="result-stats">
                    <div><strong>{encryptedText.length}</strong><span>Hex characters</span></div>
                    <div><strong>{byteCount}</strong><span>Bytes</span></div>
                    <div><strong>256-bit</strong><span>Encryption key</span></div>
                  </div>

                  <p className="result-help">
                    Copy the complete output. Switch to Decrypt and use the
                    same password to recover your message.
                  </p>
                </div>
              )}
            </div>
          ) : (
            <div className="tool-body">
              <div className="operation-title">
                <div>
                  <span className="operation-number">02 / DECRYPTION</span>
                  <h3>Recover a message</h3>
                  <p>Paste the encrypted data and enter its original password.</p>
                </div>
                <span className="operation-symbol">🔓</span>
              </div>

              <div className="field">
                <div className="field-heading">
                  <label htmlFor="encrypted-data">Encrypted hexadecimal data</label>
                  <span>{encryptedText.length} characters</span>
                </div>

                <textarea
                  id="encrypted-data"
                  value={encryptedText}
                  onChange={(event) => {
                    setEncryptedText(event.target.value);
                    setDecryptedText("");
                  }}
                  placeholder="Paste your encrypted hexadecimal data here..."
                  rows={8}
                />
              </div>

              <div className="field">
                <label htmlFor="decrypt-password">Original password</label>
                <input
                  id="decrypt-password"
                  type="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Enter the password used to encrypt"
                  autoComplete="current-password"
                />
              </div>

              <div className="button-row">
                <button
                  type="button"
                  className="primary-button"
                  onClick={runDecryption}
                  disabled={loading}
                >
                  {loading ? "Decrypting..." : "Decrypt message"}
                  <span>→</span>
                </button>
                <button type="button" className="secondary-button" onClick={clearAll}>
                  Clear
                </button>
              </div>

              {decryptedText !== "" && (
                <div className="result-panel">
                  <div className="result-heading">
                    <div>
                      <span className="result-kicker">DECRYPTION RESULT</span>
                      <h3>Original message</h3>
                    </div>
                    <button
                      type="button"
                      className="copy-button"
                      onClick={() => copyText(decryptedText)}
                    >
                      Copy message
                    </button>
                  </div>

                  <textarea
                    className="decrypted-output"
                    value={decryptedText}
                    readOnly
                    rows={5}
                    aria-label="Decrypted original message"
                  />
                </div>
              )}
            </div>
          )}

          {(error || notice) && (
            <div
              className={`feedback ${error ? "feedback-error" : "feedback-success"}`}
              role={error ? "alert" : "status"}
            >
              <span>{error ? "!" : "✓"}</span>
              {error || notice}
            </div>
          )}
        </div>
      </section>

      <section className="learning">
        <div className="learning-heading">
          <span className="overline">UNDER THE HOOD</span>
          <h2>What happens to your message?</h2>
          <p>Five steps make the encryption process work.</p>
        </div>

        <div className="steps-grid">
          <article className="step-card">
            <span>01</span>
            <h3>Plain text</h3>
            <p>Your original message is entered into the application.</p>
          </article>
          <article className="step-card">
            <span>02</span>
            <h3>Random values</h3>
            <p>A salt and a unique initialization vector are generated.</p>
          </article>
          <article className="step-card">
            <span>03</span>
            <h3>Key derivation</h3>
            <p>PBKDF2 and SHA-256 derive a 256-bit key from your password.</p>
          </article>
          <article className="step-card">
            <span>04</span>
            <h3>AES-GCM</h3>
            <p>The message is encrypted and authenticated.</p>
          </article>
          <article className="step-card">
            <span>05</span>
            <h3>Hexadecimal</h3>
            <p>The salt, IV and encrypted data are displayed as hexadecimal.</p>
          </article>
        </div>
      </section>

      <section className="security-note">
        <span className="security-note-icon">ⓘ</span>
        <div>
          <strong>Important security note</strong>
          <p>
            Keep your password and the complete encrypted output. This
            application does not store a recovery password. Losing the password
            means the encrypted message cannot be recovered. Use this project
            for learning and testing, not as a substitute for a professionally
            reviewed security system.
          </p>
        </div>
      </section>

      <footer className="footer">
        <strong>CryptoLab</strong>
        <span>Educational cryptography project</span>
        <span>Built with React and the Web Crypto API</span>
      </footer>
    </main>
  );
}

export default App;
