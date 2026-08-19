import { describe, it, expect } from 'vitest';
import { tenant_bucket_name } from '@/adapters/tenant-bucket-name';

describe('tenant_bucket_name', () => {
  it('falls back to the atlas-{tenant_id} convention', () => {
    expect(tenant_bucket_name('tenant-1')).toBe('atlas-tenant-1');
    expect(tenant_bucket_name('tenant-1', undefined)).toBe('atlas-tenant-1');
  });

  it('treats an empty override as unset', () => {
    expect(tenant_bucket_name('tenant-1', '')).toBe('atlas-tenant-1');
  });

  it('returns the override when one is configured', () => {
    expect(tenant_bucket_name('tenant-1', 'acme-compliance-archive')).toBe(
      'acme-compliance-archive',
    );
  });

  it('rejects an override S3 could never address', () => {
    expect(() => tenant_bucket_name('tenant-1', 'Acme_Archive')).toThrow(/Invalid s3_bucket/);
  });
});
