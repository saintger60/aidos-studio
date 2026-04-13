---
id: infrastructure-as-code
title: Infrastructure as Code
triggers: [iac, terraform, pulumi, cloudformation, infrastructure as code, provisioning, ansible, opentofu]
domains: [devops, infrastructure]
taskTypes: [infra-setup]
weight: 8
---

# Infrastructure as Code Protocol

## Tooling Decision

| Use Case              | Tool       |
|-----------------------|------------|
| Cloud infra (AWS/GCP) | Terraform  |
| App-layer infra       | Pulumi     |
| K8s resources         | Helm + Kustomize |
| Secrets               | Vault / Sealed Secrets |

## Terraform Module Structure

```
infra/
  modules/
    vpc/
      main.tf
      variables.tf
      outputs.tf
      README.md
    eks/
    rds/
  environments/
    dev/
      main.tf       # calls modules
      terraform.tfvars
      backend.tf
    staging/
    prod/
  .terraform-version  # pin version
```

Each module has `variables.tf` (typed + described), `outputs.tf`, and `README.md`.

## State Management

```hcl
terraform {
  backend "s3" {
    bucket         = "org-tf-state"
    key            = "env/service/terraform.tfstate"
    region         = "us-east-1"
    encrypt        = true
    dynamodb_table = "org-tf-locks"
  }
}
```

- One state file per environment per service
- DynamoDB lock table mandatory — no concurrent applies
- State files never committed to git
- Remote state references via `terraform_remote_state` data source

## Drift Detection

```yaml
# Scheduled workflow — runs every 6h
- name: Terraform Plan
  run: terraform plan -detailed-exitcode
  # exit 2 = drift detected → open GitHub issue automatically
```

Alert on drift within 15 minutes. Auto-remediation only in dev. Staging/prod = human approval.

## Environment Provisioning

```hcl
# variables.tf in each env
variable "environment" {
  type    = string
  validation {
    condition     = contains(["dev", "staging", "prod"], var.environment)
    error_message = "Must be dev, staging, or prod."
  }
}
```

- `dev`: auto-apply on merge to `develop`
- `staging`: plan on PR, apply on merge to `main`
- `prod`: plan on merge to `main`, manual apply with MFA

## Module Registry

Internal modules published to Terraform Cloud Private Registry or git tags:

```hcl
module "vpc" {
  source  = "git::https://github.com/org/tf-modules.git//vpc?ref=v2.1.0"
  # always pin to a tag, never HEAD
}
```

Module versioning: semantic versioning, changelog in module README.

## Pulumi Structure

```typescript
// index.ts
import { VpcComponent } from './components/vpc';
import { EksComponent } from './components/eks';

const vpc = new VpcComponent('main', { cidr: '10.0.0.0/16' });
const eks = new EksComponent('main', { vpcId: vpc.id });

export const kubeconfig = eks.kubeconfig;
```

Stack configs in `Pulumi.<stack>.yaml`. Secrets via `pulumi config set --secret`.

## Naming Conventions

```
{org}-{env}-{service}-{resource}
# e.g.: acme-prod-api-rds, acme-dev-worker-sqs
```

Tags mandatory on all resources:
```hcl
default_tags {
  tags = {
    Environment = var.environment
    Service     = var.service_name
    ManagedBy   = "terraform"
    Owner       = var.team
  }
}
```

## Claude Kurallari

- `terraform apply` komutunu dogrudan calistirma — plan ciktisini goster, onay iste
- State dosyasini asla git'e commit etme (`.tfstate`, `.tfstate.backup`)
- Hardcoded secret/credential yazmak yasak — `var` ya da data source kullan
- Module source'u `?ref=` olmadan kullanma (unversioned module)
- `prod` ortaminda auto-apply yapma — manuel onay zorunlu
- Drift tespitinde issue ac, sessizce gec
- `destroy` komutunu calistirmadan once kullanicidan onay al
