---
id: authorization-protocol
title: Authorization Protocol
triggers: [authorization, rbac, abac, permissions, roles, access control, policy, casbin, yetki, yetkilendirme]
domains: [auth, security]
taskTypes: [feature, security-review]
weight: 10
---

# Authorization Protocol

## RBAC (Role-Based Access Control)

- Roller flat değil hiyerarşik olmalı: `admin > editor > viewer`
- Role assignment: kullanıcıya değil, gruba ata (group-based)
- Permission = `resource:action` formatı (`invoice:read`, `invoice:write`)
- Roller DB'de sakla, hard-code etme — runtime'da değiştirilebilir olsun

```typescript
// Permission check helper
function can(user: User, permission: string): boolean {
  return user.roles.some(role =>
    role.permissions.includes(permission) || role.permissions.includes('*')
  );
}
```

## ABAC (Attribute-Based Access Control)

- Policy = subject + action + resource + environment (XACML konsepti)
- Attribute örnekleri: `user.department`, `resource.owner`, `env.time`
- Karmaşık politikalar için OPA (Open Policy Agent) kullan
- ABAC + RBAC hibrit: önce rol kontrol et, sonra attribute filtrele

```rego
# OPA policy örneği
allow {
  input.user.roles[_] == "manager"
  input.resource.department == input.user.department
}
```

## Least Privilege

- Default: deny all — sadece explicit grant ile erişim
- Service account'lara minimum gerekli izin ver
- Database user'ları: her servis için ayrı user, sadece kendi tablolarına erişim
- IAM role'leri: wildcard `*` action kullanma

## Resource-Level Authorization

- Her API endpoint'inde hem authentication hem authorization kontrol et
- Resource ownership check: `resource.userId === currentUser.id`
- Bulk endpoint'lerde her item'ı ayrı kontrol et
- IDOR (Insecure Direct Object Reference) koruması: sequential ID yerine UUID

```typescript
// Middleware ile resource-level auth
async function authorizeResource(req, res, next) {
  const doc = await Document.findById(req.params.id);
  if (!doc || doc.ownerId !== req.user.id) {
    return res.status(403).json({ error: 'Forbidden' });
  }
  req.resource = doc;
  next();
}
```

## Policy-as-Code

- Authorization kurallarını kod olarak yönet (OPA, Casbin, Cedar)
- Policy değişikliklerini PR review ile onaylat
- Policy unit test yaz — her kritik senaryo için
- Audit log: her authorization kararını logla (allow/deny + reason)

```typescript
// Casbin örneği
const enforcer = await newEnforcer('model.conf', 'policy.csv');
const allowed = await enforcer.enforce(user, resource, action);
```

## Permission Model Tasarımı

- Scope genişliği sırasıyla: `admin` → `org:admin` → `project:admin` → `resource:write`
- UI'da sadece yetkili aksiyonları göster — ancak sunucu tarafında da doğrula
- Super-admin role'ü için ikinci faktör veya separate auth flow

---

## Claude Kurallari

1. Authorization kontrolü her endpoint'te zorunlu — auth middleware yeterli değil.
2. Resource sahibini doğrulamadan ID ile veri döndürme (IDOR yasak).
3. Default olarak tüm erişimi reddet — sadece açıkça tanımlanmış izinler geçerli.
4. Bulk/list endpoint'lerde ownership filter'ı query'ye ekle.
5. Policy değişikliklerini kod review olmadan production'a taşıma.
6. `isAdmin` gibi boolean flag'ler yerine granüler permission sistemi kullan.
7. Authorization kararlarını structured log olarak kaydet.
