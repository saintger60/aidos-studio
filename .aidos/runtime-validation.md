---
id: runtime-validation
title: Runtime Schema Validation
triggers: [zod, valibot, yup, validate, parse, safeparse, boundary, schema, input, fetch validation, env validation, runtime, validation, ajv]
domains: [engineering, backend]
taskTypes: [feature, security-review]
weight: 10
---

# Runtime Schema Validation (Zod/Valibot)

## Neden Gerekli?

TypeScript tipleri **compile-time'da silinir**. Runtime'da gelen veri — HTTP body,
env vars, external API response, form input — hiçbir type guarantee taşımaz.
Validation yapmamak, production'da tip uyumsuzluğu kaynaklı sessiz hatalara yol açar.

**Validation boundary'ler:**
- HTTP request body (POST/PUT/PATCH)
- Environment variables (startup'ta)
- External API responses (third-party JSON)
- Form inputs
- File uploads (type + size + content)
- localStorage / sessionStorage reads
- URL search params

---

## Zod Temelleri

```typescript
import { z } from "zod";

// Temel tipler
const UserSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1).max(100),
  age: z.number().int().positive().optional(),
  role: z.enum(["admin", "user", "guest"]),
  tags: z.array(z.string()).default([]),
  metadata: z.record(z.unknown()).nullable(),
});

// TypeScript tipi infer et — ayrıca interface yazmaya gerek yok
type User = z.infer<typeof UserSchema>;

// .parse(): hata fırlatır
const user = UserSchema.parse(rawData); // throws ZodError

// .safeParse(): hata fırlatmaz, Result döner
const result = UserSchema.safeParse(rawData);
if (!result.success) {
  console.error(result.error.issues);
} else {
  console.log(result.data); // User
}
```

---

## YANLIS vs DOGRU

### HTTP Request Body Validation

```typescript
// YANLIS: type assertion ile sahte güven
app.post("/users", async (req, res) => {
  const body = req.body as CreateUserDto; // runtime'da hiçbir garantisi yok!
  await db.users.create(body);
});

// DOGRU: Zod ile sınırda validate et
const CreateUserSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  name: z.string().min(1),
});

app.post("/users", async (req, res) => {
  const result = CreateUserSchema.safeParse(req.body);
  if (!result.success) {
    return res.status(400).json({
      error: "Validation failed",
      issues: result.error.issues.map((i) => ({
        field: i.path.join("."),
        message: i.message,
      })),
    });
  }
  // result.data artık tip-güvenli
  await db.users.create(result.data);
});
```

### Environment Variable Validation (Startup'ta)

```typescript
// YANLIS: process.env doğrudan erişim, undefined riski
const port = process.env.PORT; // string | undefined
const dbUrl = process.env.DATABASE_URL; // kullanılmadan önce undefined olabilir

// DOGRU: startup'ta tek seferde validate et, fail fast
const EnvSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]),
  PORT: z.coerce.number().int().positive().default(3000),
  DATABASE_URL: z.string().url(),
  JWT_SECRET: z.string().min(32),
  REDIS_URL: z.string().url().optional(),
});

// env.ts — app başlamadan önce çalıştır
const _env = EnvSchema.safeParse(process.env);
if (!_env.success) {
  console.error("Invalid environment variables:");
  console.error(_env.error.format());
  process.exit(1); // fail fast
}
export const env = _env.data;
// Artık env.DATABASE_URL her zaman string, asla undefined değil
```

### External API Response Validation

```typescript
// YANLIS: dış API'nin her zaman beklenen formatı döneceğini varsaymak
const response = await fetch("https://api.example.com/users/1");
const user = (await response.json()) as User; // tehlikeli!
console.log(user.email.toLowerCase()); // runtime TypeError riski

// DOGRU: parse + guard
const ExternalUserSchema = z.object({
  id: z.number(),
  email: z.string().email(),
  name: z.string(),
  // Bilinmeyen fieldları at (strip by default)
});

const response = await fetch("https://api.example.com/users/1");
const raw = await response.json();
const result = ExternalUserSchema.safeParse(raw);
if (!result.success) {
  throw new Error(`Unexpected API response shape: ${result.error.message}`);
}
const user = result.data; // tip-güvenli
```

### Form Validation (react-hook-form + Zod)

```typescript
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

const LoginSchema = z.object({
  email: z.string().email("Geçerli bir e-posta girin"),
  password: z.string().min(8, "Şifre en az 8 karakter olmalı"),
});

type LoginForm = z.infer<typeof LoginSchema>;

function LoginPage() {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginForm>({
    resolver: zodResolver(LoginSchema),
  });

  return (
    <form onSubmit={handleSubmit(async (data) => {
      // data: LoginForm — tip-güvenli, validation geçti
      await login(data);
    })}>
      <input {...register("email")} />
      {errors.email && <span>{errors.email.message}</span>}
      <input type="password" {...register("password")} />
      {errors.password && <span>{errors.password.message}</span>}
      <button type="submit">Giriş</button>
    </form>
  );
}
```

### Custom Validation (.refine)

```typescript
const PasswordSchema = z
  .object({
    password: z.string().min(8),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Şifreler eşleşmiyor",
    path: ["confirmPassword"], // hatanın hangi field'a ait olduğu
  });

// Async refine (DB'de unique check)
const UsernameSchema = z.object({
  username: z.string().min(3).max(20),
}).refine(
  async (data) => {
    const exists = await db.users.findByUsername(data.username);
    return !exists;
  },
  { message: "Bu kullanıcı adı zaten alınmış" }
);
// .parseAsync() veya .safeParseAsync() kullan
```

---

## tRPC + Zod (API Route Validation)

```typescript
// DOGRU: tRPC router'da input validation
import { z } from "zod";
import { router, publicProcedure } from "./trpc";

export const userRouter = router({
  create: publicProcedure
    .input(
      z.object({
        name: z.string().min(1),
        email: z.string().email(),
      })
    )
    .mutation(async ({ input }) => {
      // input: { name: string, email: string } — garantili
      return db.users.create(input);
    }),
});
```

---

## Kütüphane Seçimi

| Kütüphane | Ne Zaman | Avantaj |
|-----------|----------|---------|
| **Zod** | Genel amaç, tRPC, Next.js | En geniş ekosistem, `z.infer` |
| **Valibot** | Bundle size kritikse | Modüler, tree-shakeable (~10x küçük) |
| **Yup** | Eski codebase, Formik kullananlar | Mature, Formik native |
| **Joi** | Node.js backend only | Güçlü, ama büyük bundle |

Yeni proje → **Zod**. Bundle size < 5KB kısıtı → **Valibot**.

---

## Hata Mesajı Formatı

```typescript
// Kullanıcıya gösterilecek hata formatı
function formatZodError(error: z.ZodError): Record<string, string> {
  return Object.fromEntries(
    error.issues.map((issue) => [
      issue.path.join(".") || "root",
      issue.message,
    ])
  );
}

// Çıktı: { "email": "Invalid email", "name": "String must contain at least 1 character(s)" }
```

---

## Claude Kurallari

- HTTP body, env var, external API response ve form input'larini **her zaman** Zod ile validate et
- `.parse()` degil **`.safeParse()`** tercih et — unhandled exception'dan kac
- Zod schema'dan `z.infer<typeof Schema>` ile tip turet — duplicate type yazmak yasak
- Env validation `process.exit(1)` ile fail fast olmali — startup'ta yakala
- `as SomeType` cast'i bir validation boundary'yi gecmemeli — bu kural katı
- tRPC procedure'lerde `.input(ZodSchema)` zorunlu
- `.refine()` async ise `.safeParseAsync()` kullan, sync `safeParse()` degil
