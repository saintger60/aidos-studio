---
id: error-handling-philosophy
title: Error Handling Philosophy
triggers: [error handling, exceptions, try catch, result type, either, neverthrow, error boundary, throw]
domains: [engineering]
taskTypes: [feature, refactor]
weight: 8
---

# Error Handling Philosophy — Karar Cercevesi

> "Hata olmadi" diye ummak programlama degil. Her hata islenmis, loglanmis ya da toparlanmis olmali.

---

## Expected vs Exceptional Errors

**Expected (beklenen) hata** — normal is akisinin parcasi. Result/Option ile donut.
**Exceptional (beklenmedik) hata** — programlama hatasi veya sistem arizi. throw/panic.

```typescript
// Expected hata — kullanici bulunamadi, bu normal bir durum
// WRONG: throw atmak
async function findUser(id: string): Promise<User> {
  const user = await db.findById(id);
  if (!user) throw new Error('User not found'); // caller try/catch yapmayi unutabilir
  return user;
}

// RIGHT: Result tipi ile
type Result<T, E = Error> = { ok: true; value: T } | { ok: false; error: E };

async function findUser(id: string): Promise<Result<User, 'NOT_FOUND'>> {
  const user = await db.findById(id);
  if (!user) return { ok: false, error: 'NOT_FOUND' };
  return { ok: true, value: user };
}

// Caller zorlanarak error durumunu handle eder
const result = await findUser(id);
if (!result.ok) {
  return res.status(404).json({ error: 'User not found' });
}
// result.value burada User oldugu garantili
```

---

## Karar Matrisi: Result mi, throw mi?

| Durum | Kullan |
|-------|--------|
| Kullanici bulunamadi | `Result<User, 'NOT_FOUND'>` |
| Gecersiz input | `Result<T, ValidationError>` |
| Dis API cevap vermedi | `Result<T, NetworkError>` |
| DB baglantiyi kaybetti | `throw` / `panic` |
| Null pointer deref | `throw` (programming error) |
| Asla olmamali denen durum | `throw` (invariant violation) |

---

## Go — Errors as Values

```go
// WRONG: error'u yoksaymak
user, _ := userRepo.FindByID(id) // _ ile discard = YASAK

// WRONG: wrap etmeden propagate
func GetUser(id string) (*User, error) {
    return userRepo.FindByID(id) // Stack trace kaybolur
}

// RIGHT: Wrap et, context ekle
func GetUser(id string) (*User, error) {
    user, err := userRepo.FindByID(id)
    if err != nil {
        return nil, fmt.Errorf("GetUser(%s): %w", id, err) // %w = unwrappable
    }
    return user, nil
}

// Caller'da spesifik hata kontrolu
if errors.Is(err, ErrNotFound) { /* 404 don */ }
if errors.As(err, &validationErr) { /* 400 don */ }
```

---

## Rust — Result ve Option

```rust
// WRONG: unwrap() production'da panic riski
let user = db.find_user(id).unwrap(); // panic if None

// RIGHT: ? operatoru ile propagate
async fn get_user(id: &str) -> Result<User, AppError> {
    let user = db.find_user(id).await?; // Error'u otomatik propagate eder
    Ok(user)
}

// Option -> Result donusumu
let user = db.find_user(id)
    .ok_or(AppError::NotFound(id.to_string()))?;
```

---

## TypeScript — Katmanlar Arasi Propagation

```typescript
// Repository katmani — DB hatalarini wrap et
class UserRepository {
  async findById(id: string): Promise<User | null> {
    try {
      return await this.db.users.findUnique({ where: { id } });
    } catch (err) {
      // DB hatasi exceptional — wrap ederek yukari fir
      throw new DatabaseError('UserRepository.findById', err);
    }
  }
}

// Service katmani — domain hatalarini Result'a cevir
class UserService {
  async getUser(id: string): Promise<Result<User, AppError>> {
    const user = await this.repo.findById(id); // DB hatasi throw edebilir
    if (!user) return { ok: false, error: new NotFoundError('User', id) };
    return { ok: true, value: user };
  }
}

// Controller katmani — HTTP'e map et
class UserController {
  async getUser(req: Request, res: Response) {
    try {
      const result = await this.userService.getUser(req.params.id);
      if (!result.ok) return res.status(result.error.httpStatus).json({ error: result.error.message });
      return res.json(result.value);
    } catch (err) {
      // Unexpected error — 500
      logger.error('Unexpected error in getUser', { err, userId: req.params.id });
      return res.status(500).json({ error: 'Internal server error' });
    }
  }
}
```

---

## Swift — throws + Result

```swift
// throws: caller'i handle etmeye zorlar
func findUser(id: String) throws -> User {
    guard let user = database.find(id) else {
        throw UserError.notFound(id) // Expected error
    }
    return user
}

// async Result: non-throwing async context
func fetchUser(id: String) async -> Result<User, UserError> {
    do {
        let user = try await apiClient.getUser(id)
        return .success(user)
    } catch {
        return .failure(.networkError(error))
    }
}
```

---

## "Handled" Ne Demek?

Bir hata asagidakilerden en az birini karsilamalidir:

1. **Logged** — structured log ile kaydedildi (severity + context)
2. **User-notified** — kullaniciya anlamlı mesaj gonderildi
3. **Recovered** — fallback ile sistem devam etti

```typescript
// WRONG: Silent catch — hic biri karsilanmiyor
try {
  await sendEmail(user);
} catch {
  // Hic bir sey yapma... sessizce yut
}

// WRONG: Log ama recovery yok
try {
  await sendEmail(user);
} catch (err) {
  console.log(err); // console.log log degil, structured logger kullan
}

// RIGHT: Log + fallback + user notification
try {
  await emailService.send(user);
} catch (err) {
  logger.error('Email send failed', { userId: user.id, err });
  await notificationQueue.push({ type: 'email_retry', userId: user.id });
  // Hata kullaniciya yansimaz — asenkron retry
}
```

---

## Error Hierarchy

```typescript
// 3 ana kategori — farkli davranis
abstract class AppError extends Error {
  abstract readonly httpStatus: number;
}

// 1. User Error — kullanicinin hatasi, 4xx
class ValidationError extends AppError {
  httpStatus = 400;
}
class NotFoundError extends AppError {
  httpStatus = 404;
}
class UnauthorizedError extends AppError {
  httpStatus = 401;
}

// 2. Integration Error — dis servis hatasi, 502/503
class ExternalServiceError extends AppError {
  httpStatus = 502;
  constructor(public readonly service: string, cause: unknown) { super('...', { cause }); }
}

// 3. System Error — bizim bug'imiz, 500
class InternalError extends AppError {
  httpStatus = 500;
}
```

---

## Global Error Boundary

```typescript
// Express global handler
app.use((err: Error, req: Request, res: Response, next: NextFunction) => {
  if (err instanceof AppError) {
    logger.warn('App error', { status: err.httpStatus, message: err.message, path: req.path });
    return res.status(err.httpStatus).json({ error: err.message });
  }
  // Beklenmeyen hata — tam stack ile logla
  logger.error('Unhandled error', { err, path: req.path, method: req.method });
  return res.status(500).json({ error: 'Internal server error' });
});
```

---

## Claude Kurallari

1. Bos `catch {}` veya `catch { /* ignore */ }` blogu goruldugunde BLOK — hic bir PR'dan gecmemeli.
2. `console.log(err)` yerine structured logger (`logger.error`) kullanilmali.
3. Go'da `_` ile error discard edilemez — her error kontrol edilmeli.
4. Expected error'lar (not found, invalid input) `throw` degil `Result/Option` ile donulmeli.
5. Error hierarchy uygulanmali: user / integration / system — farkli HTTP status ve log severity.
6. Her katman (repo, service, controller) kendi error mapping sorumluluğunu tasimali.
7. Global error boundary olmayan bir uygulama eksik kabul edilir — middleware/boundary zorunlu.
