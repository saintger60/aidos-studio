---
id: encryption-protocol
title: Encryption Protocol
triggers: [encryption, crypto, aes, rsa, kms, key management, at rest, in transit, tls, sifrele]
domains: [security]
taskTypes: [feature, security-review]
weight: 9
---

# Encryption Protocol

## Data in Transit

- TLS 1.2 minimum, TLS 1.3 tercih
- Cipher suite: `TLS_AES_256_GCM_SHA384`, `TLS_CHACHA20_POLY1305_SHA256`
- HSTS header zorunlu: `Strict-Transport-Security: max-age=31536000; includeSubDomains`
- Certificate pinning: mobil app'lerde uygula
- mTLS: servisler arası iletişimde (service mesh veya manuel)

```nginx
# nginx TLS konfigürasyonu
ssl_protocols TLSv1.2 TLSv1.3;
ssl_ciphers ECDHE-ECDSA-AES256-GCM-SHA384:ECDHE-RSA-AES256-GCM-SHA384;
ssl_prefer_server_ciphers off;
add_header Strict-Transport-Security "max-age=31536000" always;
```

## Data at Rest

- Disk encryption: AES-256 (LUKS, AWS EBS encryption, GCP CMEK)
- Database field encryption: hassas alanlar için uygulama seviyesi şifreleme
- Backup encryption: backup'lar ayrı key ile şifrele
- Algoritma: AES-256-GCM (authenticated encryption — hem şifreler hem doğrular)

```typescript
// Node.js AES-256-GCM şifreleme
import { randomBytes, createCipheriv, createDecipheriv } from 'crypto';

function encrypt(plaintext: string, key: Buffer): { iv: string; tag: string; data: string } {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  return {
    iv: iv.toString('base64'),
    tag: cipher.getAuthTag().toString('base64'),
    data: encrypted.toString('base64'),
  };
}
```

## Password Hashing

- bcrypt: `cost factor >= 12` (production minimum)
- argon2id: tercih edilen — `memory: 64MB, iterations: 3, parallelism: 4`
- SHA-256/MD5 ile şifre saklama kesinlikle yasak
- Pepper: app-level secret ile ek katman (breach durumunda rainbow table koruması)

```typescript
import argon2 from 'argon2';

const hash = await argon2.hash(password, {
  type: argon2.argon2id,
  memoryCost: 65536,  // 64MB
  timeCost: 3,
  parallelism: 4,
});
```

## Key Management

- Key'leri kaynak kodda saklama — secret manager kullan
- Key rotation: production'da 90 günde bir otomatik
- Key versioning: eski key ile şifrelenmiş veriyi re-encrypt et rotation sonrası
- Symmetric keys: 256-bit minimum
- RSA: 2048-bit minimum, tercihen 4096-bit

## Envelope Encryption

- Data Encryption Key (DEK): her kayıt/obje için ayrı
- Key Encryption Key (KEK): DEK'i şifreler, HSM'de veya KMS'de saklanır
- AWS KMS / GCP KMS / HashiCorp Vault kullan
- DEK'i encrypted olarak veriyle birlikte sakla

```
[Plaintext] → encrypt(DEK) → [Ciphertext]
[DEK]       → encrypt(KEK) → [Encrypted DEK] (veriyle birlikte sakla)
[KEK]       → AWS KMS / HSM (asla uygulamaya gelmiyor)
```

## HSM

- FIPS 140-2 Level 3 sertifikalı HSM: imzalama ve KEK operasyonları için
- Cloud seçenekleri: AWS CloudHSM, Azure Dedicated HSM
- Private key'ler HSM'den hiç çıkmamalı

---

## Claude Kurallari

1. TLS 1.1 veya altını etkinleştirme — minimum TLS 1.2.
2. `HS256` JWT'de symmetric key en az 256-bit olmalı.
3. Password hash'i için bcrypt/argon2 dışında algoritma kullanma.
4. Encryption key'i environment variable olarak bile doğrudan koda yazma.
5. AES-CBC yerine AES-GCM kullan — authenticated encryption zorunlu.
6. IV/nonce asla sabit veya sequential olmasın — her şifrelemede random.
7. Envelope encryption olmadan 10KB+ veri şifreleme.
