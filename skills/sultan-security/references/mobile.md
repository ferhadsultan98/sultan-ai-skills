# Reference: Mobile Application Security (OWASP MASVS)

## Contents

- Platform keystore & secure storage (MASVS-STORAGE)
- Insecure local persistence & data leakage
- Deep links, universal links & intent security (MASVS-PLATFORM)
- Android IPC & component export security
- WebView security & JavaScript bridges
- Biometric authentication & local vs server auth (MASVS-AUTH)
- Network security & TLS validation (MASVS-NETWORK)
- Build flags & embedded credentials (MASVS-CODE)

---

## Platform Keystore & Secure Storage (MASVS-STORAGE)

Mobile applications handling authentication tokens, cryptographic keys, or private user data must leverage hardware-backed platform security:

### 1. Android Keystore System:
- Use Android Keystore provider (`AndroidKeyStore`) with keys generated inside secure hardware (TEE / StrongBox).
- Cryptographic keys must never be extracted in plaintext into application memory or stored in shared preferences.
- EncryptedSharedPreferences (Jetpack Security) backed by MasterKey is acceptable for key-value credentials.

### 2. iOS Keychain Services:
- Store tokens, secrets, and private keys in Keychain Services with appropriate accessibility attributes:
  - `kSecAttrAccessibleAfterFirstUnlock`: Accessible while device is unlocked.
  - `kSecAttrAccessibleWhenPasscodeSetThisDeviceOnly`: Bound to current device passcode, non-migrating to iCloud backups.
- For high-security keys, leverage the Secure Enclave (`kSecAccessControlBiometryAny` or `kSecAccessControlPrivateKeyUsage`).

---

## Insecure Local Persistence & Data Leakage

1. **Insecure Storage Anti-Patterns**:
   - Storing credentials, session tokens, or PII in React Native `AsyncStorage` (stored in unencrypted SQLite / XML files).
   - Plain Android `SharedPreferences` or iOS `UserDefaults`.
   - Plain unencrypted SQLite databases.
   - Remediation: Use SQLCipher / Room with SQLCipher, Keychain, or EncryptedSharedPreferences.
2. **System Log Leakage**:
   - Printing sensitive tokens, passwords, or request bodies to `Log.d()` (Android) or `NSLog()` / `print()` (iOS). These are readable via adb logcat or crash reporting SDKs.
3. **Clipboard Caching**:
   - Does copying sensitive fields (credit cards, OTPs, passwords) leave data in the global system clipboard without setting expiration (`ClipDescription.EXTRA_IS_SENSITIVE`)?
4. **App Switcher Screenshots**:
   - When the app transitions to the background, the OS captures a snapshot of the current window. Sensitive screens (banking, health) must obscure the window in `onPause()` (Android `FLAG_SECURE`) or `applicationDidEnterBackground` (iOS).
5. **Auto-Backup Leakage**:
   - Android: Setting `android:allowBackup="true"` without an explicit `android:fullBackupContent` filter allows extraction of app data via `adb backup`.
6. **Push Notification Data Leakage**:
   - Including sensitive data (passwords, OTPs, full credit card numbers, confidential health/financial details) in push notification payloads (FCM / APNs) exposes the data to third-party push servers, intermediate proxies, and lockscreen previews.
   - Remediation: Send a generic signal ("You have a new message") and fetch sensitive content over authenticated TLS upon app launch.

---

## Deep Links, Universal Links & Intent Security (MASVS-PLATFORM)

Custom URL schemes and deep links are entry points that can be triggered by third-party applications or malicious web pages:

1. **Custom Scheme Hijacking**:
   - Custom schemes (`myapp://`) can be registered by any installed app on Android. If sensitive data (OAuth authorization codes, reset tokens) is transmitted via custom scheme, a rogue app can intercept it.
   - Remediation: Use verified Android App Links and iOS Universal Links (backed by `assetlinks.json` and `apple-app-site-association` on the verified HTTPS domain).
2. **Deep Link Parameter Injection**:
   - Treat all deep link parameters as untrusted input. Validate URLs, actions, and state tokens before navigation or triggering mutations.

---

## Android IPC & Component Export Security

Android components (Activities, Services, Broadcast Receivers, Content Providers) can be reached by other apps on the device:

### Review Checklist:
1. **Explicit Export Status**:
   - Every component in `AndroidManifest.xml` must set `android:exported="false"` unless intended for external cross-app communication.
   - Components declaring an `<intent-filter>` are exported by default on older API levels; explicitly set `android:exported="false"`.
2. **Permission Protection**:
   - If a component must be exported, protect it with a custom permission with `protectionLevel="signature"` so only apps signed with the same key can invoke it.
3. **Implicit Intent Hijacking**:
   - Sending sensitive data or broadcast events via implicit intents allows any registered receiver to intercept the payload. Use explicit intents specifying the target package name.

---

## WebView Security & JavaScript Bridges

1. **JavaScript Bridge (`addJavascriptInterface`)**:
   - Exposing native Java/Kotlin objects to JavaScript in a WebView allows any script running in that WebView to invoke native methods.
   - Ensure native methods are restricted with `@JavascriptInterface` (API 17+), and load only trusted, HTTPS-enforced internal domains.
2. **File Scheme Access**:
   - Disable dangerous file scheme flags unless strictly required:
     `setAllowFileAccess(false)`, `setAllowFileAccessFromFileURLs(false)`, `setAllowUniversalAccessFromFileURLs(false)`.

---

## Biometric Authentication & Local vs Server Auth (MASVS-AUTH)

1. **Boolean Callback Flaw**:
   - Relying on a client-side boolean callback (`onAuthenticationSucceeded()`) to unlock server data is easily bypassed via instrumentation (Frida) or memory manipulation.
2. **Cryptographic Key Binding**:
   - True biometric authentication must unlock a cryptographic key stored in Android Keystore / iOS Secure Enclave (`setUserAuthenticationRequired(true)`).
   - The unlocked private key signs a server-issued challenge; the server verifies the signature before releasing protected assets.

---

## Network Security & TLS Validation (MASVS-NETWORK)

1. **TrustManager Bypass**:
   - Custom `X509TrustManager` implementations that fail to validate certificate chains (e.g. empty `checkServerTrusted()` methods) allow transparent Man-in-the-Middle (MitM) attacks.
2. **Cleartext Traffic**:
   - Android: `android:usesCleartextTraffic="false"` in `AndroidManifest.xml` and strict `network_security_config.xml`.
   - iOS: App Transport Security (ATS) exceptions (`NSAllowsArbitraryLoads`) must not be enabled globally in production builds.
3. **Certificate Pinning**:
   - When the threat model requires protection against compromised public CAs, implement certificate/public-key pinning with backup pin rotation policies.

---

## Build Flags & Embedded Credentials (MASVS-CODE)

1. **Debuggable Builds**:
   - Setting `android:debuggable="true"` in production builds allows arbitrary debugging, process attachment, and memory inspection via `ptrace`.
2. **Hardcoded Secrets**:
   - API secrets, private encryption keys, or backend service credentials embedded in native code, Java strings, or asset files are readily extractable via APK decompilation (`jadx`, `apktool`).
