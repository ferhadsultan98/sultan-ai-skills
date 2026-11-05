# Reference: Cryptography & Secrets Management

## Contents

- Weak & broken cryptographic primitives
- Symmetric cipher modes & IV/nonce reuse
- Password hashing & key derivation (KDF)
- Pseudorandom number generators (PRNG)
- Key management & lifecycle
- Hardcoded credentials & secret exposure

---

## Weak & Broken Cryptographic Primitives

Flag exact primitives with proven theoretical or practical weaknesses:

1. **Broken Hash Functions**:
   - MD5 and SHA-1: Broken for digital signatures and collision resistance. Acceptable only for legacy checksums where collision resistance is not security-sensitive.
   - Recommended: SHA-256, SHA-384, SHA-512, or SHA-3 for hashing; HMAC-SHA256 for message authentication.
2. **Broken Ciphers**:
   - DES, 3DES, RC4, Blowfish (small 64-bit block size vulnerable to Sweet32).
   - Recommended: AES-256-GCM, ChaCha20-Poly1305.

---

## Symmetric Cipher Modes & IV/Nonce Reuse

1. **Electronic Codebook (ECB) Mode**:
   - Anti-pattern: `Cipher.getInstance("AES/ECB/PKCS5Padding")` or `AES.new(key, AES.MODE_ECB)`.
   - Impact: Identical plaintext blocks produce identical ciphertext blocks, leaking structural patterns without knowing the key.
   - Remediation: Authenticated Encryption with Associated Data (AEAD) modes such as AES-GCM or ChaCha20-Poly1305.
2. **Initialization Vector (IV) & Nonce Reuse**:
   - **AES-GCM Nonce Reuse**: Reusing a nonce with the same key in AES-GCM destroys the integrity guarantee and allows an attacker to forge ciphertexts and recover authentication keys.
   - **Static IV in CBC Mode**: Using a static, hardcoded, or zero-filled IV in CBC mode allows an attacker to determine if two ciphertexts share the same plaintext prefix.
   - **Remediation**: Generate a cryptographically secure, random IV/nonce for every single encryption operation using a CSPRNG, or use deterministic synthetic IV algorithms (AES-GCM-SIV, RFC 8452).

---

## Password Hashing & Key Derivation (KDF)

Standard cryptographic hash functions (SHA-256, SHA-512, MD5) are fast by design and can be brute-forced at billions of hashes per second using GPUs and ASICs.

### Review Checklist:
1. **Insecure Password Hashing**:
   - Plaintext passwords stored in database or configuration.
   - Fast hashes (even with salt): `sha256(password + salt)`.
2. **Approved Memory-Hard KDFs**:
   - **Argon2id** (RFC 9106): Industry standard and winner of the Password Hashing Competition. Minimum recommended parameters: $m=64\text{ MB}$, $t=3$ iterations, $p=4$ parallelism.
   - **bcrypt**: Acceptable standard. Minimum recommended work factor: cost 12+.
   - **PBKDF2**: Minimum 600,000 iterations for PBKDF2-HMAC-SHA256 (OWASP guidance).
3. **Key Derivation for Encryption**:
   - Deriving cryptographic encryption keys from passwords requires a proper KDF (PBKDF2, scrypt, Argon2id).
   - Deriving multiple sub-keys from a master secret requires HKDF (RFC 5869).

---

## Pseudorandom Number Generators (PRNG)

Standard library random generators are pseudo-random and predictable:

### Review Checklist:
1. **Insecure Generators in Security Contexts**:
   - JavaScript: `Math.random()`
   - Python: `random.random()`, `random.randint()`
   - Java: `java.util.Random`
   - C / C++: `rand()`, `srand()`
   - Flag as vulnerability when used to generate: session tokens, password reset tokens, MFA codes, cryptographic keys, IVs/nonces, CSRF tokens.
2. **Cryptographically Secure PRNGs (CSPRNG)**:
   - JavaScript / Node.js: `crypto.randomBytes()`, `crypto.getRandomValues()`
   - Python: `secrets.token_hex()`, `secrets.token_urlsafe()`, `os.urandom()`
   - Java: `java.security.SecureRandom`
   - Go: `crypto/rand`

---

## Key Management & Lifecycle

1. **Key Separation**:
   - Using the same cryptographic key for both encryption and digital signing is a cryptographic anti-pattern. Separate keys by usage purpose.
2. **Key Storage**:
   - Private keys and root master keys must reside in a dedicated Hardware Security Module (HSM), Cloud KMS (AWS KMS, GCP Cloud KMS, Azure Key Vault), or secure platform storage.
3. **Key Rotation**:
   - Are data encryption keys (DEKs) wrapped by key encryption keys (KEKs) using envelope encryption to allow rapid key rotation without re-encrypting entire databases?

---

## Hardcoded Credentials & Secret Exposure

Identify and classify credentials embedded in code or configuration files:

### Target Patterns:
- Cloud API keys, AWS access key IDs, Azure connection strings, GCP service account JSONs.
- Database passwords and connection URIs (`postgres://user:pass@host/db`).
- JWT signing secrets, HMAC webhook secrets, OAuth client secrets.
- Private keys (`BEGIN RSA PRIVATE KEY`, `BEGIN OPENSSH PRIVATE KEY`).

### Review Discipline:
- Verify whether the candidate secret is in production configuration vs a test fixture or local mock.
- Flag production secrets committed to git as Critical findings requiring immediate revocation, rotation, and git history purging.
