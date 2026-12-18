# Reference: Server-Side & API Vulnerability Analysis

## Contents

- Injection vulnerabilities (SQL, NoSQL, GraphQL, gRPC, Command, Template)
- Server-side request forgery (SSRF)
- XML external entity (XXE)
- Insecure deserialization & prototype pollution
- Path traversal & file handling (Zip Slip)
- File upload security
- CORS & cross-origin API exposure
- Open redirects & HTTP request smuggling
- Local/remote file inclusion (LFI/RFI) & unsafe parsers (ReDoS)
- Rate-limiting & abuse control security impact
- Safe patterns & false-positive elimination

---

## Injection Vulnerabilities

### 1. SQL / NoSQL Injection
- **SQLi**: Occurs when untrusted data is concatenated or formatted directly into a SQL query string.
  - Vulnerable: `db.execute(f"SELECT * FROM users WHERE email = '{email}'")`
  - Safe Pattern: `db.execute("SELECT * FROM users WHERE email = %s", [email])`
  - Rule: Parameterized queries and standard ORM lookups (`User.objects.filter(email=email)`) are **not** vulnerable. Flag only when raw queries or raw string concatenation bypasses the query builder.
- **NoSQLi**: Occurs when query parsers accept structured objects (like JSON dictionaries) containing query operators (`{"$ne": ""}`, `{"$gt": ""}`).
  - Remediation: Sanitize inputs with schema validation or cast to primitive strings (`String(req.body.username)`).

### 2. GraphQL & gRPC Injection
- **GraphQL Injection**: User-controlled arguments concatenated into raw GraphQL query strings:
  - Vulnerable: `graphql(query=f"{{ user(id: {user_input}) }}")`
  - Remediation: Use parameterized GraphQL variables (`query($id: ID!) { user(id: $id) }`).
- **gRPC Proto Field Injection**: User-controlled data reaching a protobuf field that is subsequently evaluated in a downstream SQL, shell, or file path operation without sanitization.

### 3. Command Injection
- Occurs when user input reaches a system shell execution sink (`os.system`, `subprocess.Popen(..., shell=True)`, `child_process.exec`).
- **Safe Pattern Discipline**:
  - `subprocess.run(["git", "log", "-n", "1", commit_hash], shell=False)` with a validated commit hash is **not** command injection.
  - Flag only when `shell=True` is enabled with unvalidated input, or when arguments allow flag injection (e.g. `--output=...`).

### 4. Template Injection (SSTI)
- Occurs when user input is rendered as a template string rather than passed as context variables.
  - Vulnerable: `jinja2.Template(user_input).render()`
  - Safe Pattern: `jinja2.Template(template_str).render(name=user_input)`

---

## Server-Side Request Forgery (SSRF)

SSRF occurs when a server fetches an external URL provided or manipulated by an untrusted client without isolating internal network boundaries.

### Review Checklist:
1. **Target Sinks**: Functions fetching remote resources (HTTP client requests, URL connection handlers, PDF renderers, image import handlers).
2. **Cloud Metadata Exposure**:
   - AWS / GCP / Azure metadata services (`169.254.169.254`, `metadata.google.internal`).
   - On AWS, verify whether IMDSv2 (session-oriented token requirement) is enforced with hop limit = 1. IMDSv1 is vulnerable to simple SSRF.
3. **Private Network Address Ranges**:
   - `127.0.0.0/8`, `10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`, `169.254.0.0/16`, `fc00::/7`.
   - Check alternate representations: octal (`0177.0.0.1`), integer (`2130706433`), hexadecimal (`0x7f000001`), IPv6 mapped (`[::ffff:127.0.0.1]`).
4. **DNS Rebinding**: Does the server resolve the IP once at validation time, and re-resolve at fetch time?
   - Remediation: Resolve DNS, validate that resolved IP is outside private ranges, and connect directly to the pinned IP with the `Host` header set.

---

## XML External Entity (XXE)

Occurs when an XML parser processes XML input containing external entity declarations referencing the local filesystem or internal network.

### Review Checklist:
1. **Parser Configuration**: Does the parser explicitly disable external DTDs and entity resolution?
   - Python `defusedxml` is safe by default.
   - Python `xml.etree.ElementTree` is safe against external entities in modern Python, but vulnerable to entity expansion (Billion Laughs) unless defused.
   - Java `DocumentBuilderFactory`: Must disable external DTDs (set `disallow-doctype-decl` to true).

---

## Insecure Deserialization & Prototype Pollution

### 1. Insecure Deserialization
- Deserializing untrusted data with native object formatters allows arbitrary code execution:
  - Python: `pickle.loads()`, `yaml.load()` without `SafeLoader`.
  - Java: `ObjectInputStream.readObject()`.
  - Node.js: `node-serialize.unserialize()`.
- Remediation: Use safe data-interchange formats (JSON, Protocol Buffers, MessagePack).

### 2. Prototype Pollution (JavaScript / Node.js)
- Occurs during recursive object merging, cloning, or path-based property setting when keys `__proto__`, `constructor`, or `prototype` are processed without filtering.
- Remediation: Validate keys or use safe dictionary containers (`Object.create(null)` or `Map`).

---

## Path Traversal & File Handling (Zip Slip)

### 1. Path Traversal
- Occurs when user-supplied filenames reach file system read, write, or delete calls:
  - Sinks: `fs.readFile()`, `open()`, `File.new()`.
  - Anti-pattern: Concatenating path with user input without path normalization and containment check.
- **Safe Pattern**:
  ```python
  safe_path = os.path.realpath(os.path.join(BASE_DIR, user_filename))
  if not safe_path.startswith(os.path.realpath(BASE_DIR) + os.sep):
      raise SecurityError("Path traversal attempt detected")
  ```

### 2. Zip Slip / Archive Traversal
- Occurs when extracting archive files (ZIP, TAR, GZ) whose entry names contain path traversal sequences (such as directory escape sequences like dot-dot-slash etc/passwd).
- Remediation: Validate each entry's target destination before writing to disk.

---

## File Upload Security

1. **Storage Location**: Uploaded files must be stored outside the web server document root, or served through a private object storage bucket with pre-signed download URLs.
2. **Executable Extensions**: Ensure web server configuration cannot execute uploaded files (`.php`, `.phtml`, `.jsp`, `.asp`, `.cgi`, `.sh`).
3. **SVG File Injection**: SVG files can contain embedded `<script>` tags, causing Stored XSS when served with `Content-Type: image/svg+xml`. Serve with `Content-Disposition: attachment` or sanitize with an SVG sanitizer.
4. **Content-Type & Magic Byte Validation**: Do not rely on client-supplied `Content-Type` headers or file extensions alone; verify magic bytes where applicable.

---

## CORS & Cross-Origin API Exposure

1. **Origin Reflection**: Does the server reflect the incoming `Origin` header into `Access-Control-Allow-Origin` without strict allowlist validation?
2. **Wildcard with Credentials**: Setting `Access-Control-Allow-Origin: *` with `Access-Control-Allow-Credentials: true` is rejected by modern browsers, but reflecting untrusted origins with credentials enabled allows cross-origin data extraction.
3. **Null Origin**: Permitting `Origin: null` allows sandboxed iframes to bypass origin restrictions.

## Open Redirects
- Occurs when an application accepts an untrusted destination URL (e.g. `GET /login?redirect_url=...` or `next=...`) and issues a 301/302 redirect without validating the host against an explicit allowlist.
- Attackers use open redirects to disguise phishing links or bypass OAuth redirect_uri matching.
- Remediation: Enforce strict relative URL validation (e.g. starting with `/` but not `//` or `/\`) or check destination against an explicit domain allowlist.

---

## HTTP Request Smuggling
- Occurs when front-end reverse proxies and back-end origin servers disagree on request boundaries (`Content-Length` vs `Transfer-Encoding: chunked`, CL.TE / TE.CL differentials).
- Discrepancies allow attackers to smuggle requests that bypass front-end security controls, poison web caches, or hijack other users' requests.
- Remediation: Enforce HTTP/2 end-to-end where feasible, disable HTTP pipelining, and normalize/reject ambiguous chunked transfer-encoding requests at the gateway.

---

## Local / Remote File Inclusion (LFI / RFI)
- Occurs when dynamic imports, file loaders, or server-side includes evaluate client-controlled paths (e.g. `require('./handlers/' + req.query.action)` or `include($_GET['page'])`).
- Remediation: Map user inputs through an explicit static lookup map (dictionary / switch-case) rather than resolving dynamic paths.

---

## Unsafe Parsers & Regular Expression Denial of Service (ReDoS)
- **ReDoS**: Catastrophic backtracking in regular expressions with overlapping nested quantifiers (e.g. `(a+)+$`) evaluated against user-controlled strings, causing CPU starvation.
- **Unsafe Structured Parsers**: XML entity expansion (Billion Laughs), deep recursive JSON/YAML nesting causing stack overflow.
- Remediation: Enforce input length limits, use non-backtracking regex engines (RE2) or timeout guards, and limit parser recursion depth.

---

## Rate-Limiting & Abuse Control Security Impact
- Missing rate limits on security-sensitive endpoints (login, password reset, OTP verification, coupon redemption) allow credential stuffing, brute-force enumeration, and denial-of-inventory attacks.
- Note: Rate-limit infrastructure is managed by platform/gateway teams, but its absence on critical authentication/authorization boundaries is an application-security finding.

---

## Safe Patterns & False-Positive Elimination

Never declare a vulnerability simply because a sensitive API is called. Verify whether effective controls exist:

| Potential Concern | Verified Control (NOT a Vulnerability) |
| :--- | :--- |
| Database Query | Parameterized SQL (`%s`, `$1`, `?`) or standard ORM query (`.filter()`, `.find()`) |
| Subprocess Call | `subprocess.run(["cmd", "arg"], shell=False)` with argument array and validated input |
| File Read | Strict path canonicalization (`realpath`) with base directory prefix verification |
| Deserialization | `json.loads()` or `yaml.safe_load()` |
| XML Parsing | `defusedxml` or XML parsers with DTD resolution explicitly disabled |
