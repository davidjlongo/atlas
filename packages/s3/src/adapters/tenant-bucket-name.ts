import { assert_valid_bucket_name } from '@wisecom/atlas-core';

/**
 * Resolves the bucket holding a tenant's backups.
 *
 * Defaults to the `atlas-{tenant_id}` convention. An explicit override points
 * Atlas at a bucket the operator provisioned themselves -- typically one that
 * already carries versioning, Object Lock, and a retention policy, or one
 * whose name is fixed by an existing IAM policy or naming standard.
 *
 * An override belongs to a single configuration, and a configuration is bound
 * to one tenant, so the per-tenant isolation the convention provides is not
 * weakened: two tenants can only share a bucket if an operator configures them
 * to, and their objects are encrypted under different DEKs regardless.
 */
export function tenant_bucket_name(tenant_id: string, override?: string): string {
  if (override === undefined || override === '') return `atlas-${tenant_id}`;
  assert_valid_bucket_name(override, 's3_bucket');
  return override;
}
