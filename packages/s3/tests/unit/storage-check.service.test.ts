import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Container } from 'inversify';
import 'reflect-metadata';
import { ATLAS_CONFIG_TOKEN } from '@wisecom/atlas-core';
import type { AtlasConfig } from '@wisecom/atlas-core';
import { StorageCheckService } from '@/services/storage-check.service';
import { S3_CLIENT_TOKEN } from '@/adapters/s3-client.factory';
import { reset_bucket_cache } from '@/adapters/s3-bucket-manager';

function make_mock_s3(): { send: ReturnType<typeof vi.fn> } {
  return { send: vi.fn() };
}

function make_config(overrides: Partial<AtlasConfig> = {}): AtlasConfig {
  return {
    tenant_id: 'tenant-1',
    client_id: 'client',
    client_secret: 'secret',
    s3_endpoint: 'https://s3.example.com',
    s3_access_key: 'access',
    s3_secret_key: 'secret',
    s3_region: 'us-east-1',
    encryption_passphrase: 'passphrase-long-enough',
    ...overrides,
  };
}

describe('StorageCheckService', () => {
  let mock_s3: ReturnType<typeof make_mock_s3>;

  function make_service(config: AtlasConfig = make_config()): StorageCheckService {
    const container = new Container();
    container.bind(S3_CLIENT_TOKEN).toConstantValue(mock_s3);
    container.bind(ATLAS_CONFIG_TOKEN).toConstantValue(config);
    container.bind(StorageCheckService).toSelf();
    return container.get(StorageCheckService);
  }

  function mock_ready_bucket(): void {
    mock_s3.send
      .mockResolvedValueOnce({})
      .mockResolvedValueOnce({ Status: 'Enabled' })
      .mockResolvedValueOnce({ ObjectLockConfiguration: { ObjectLockEnabled: 'Enabled' } });
  }

  beforeEach(() => {
    mock_s3 = make_mock_s3();
    reset_bucket_cache();
  });

  it('returns readiness details for Object Lock backup', async () => {
    mock_ready_bucket();

    const result = await make_service().check_storage('tenant-1', {
      mode: 'GOVERNANCE',
      retention_days: 30,
    });

    expect(result.bucket).toBe('atlas-tenant-1');
    expect(result.reachable).toBe(true);
    expect(result.versioning_enabled).toBe(true);
    expect(result.object_lock_enabled).toBe(true);
    expect(result.requested_mode).toBe('GOVERNANCE');
    expect(result.requested_retention_days).toBe(30);
    expect(result.resolved_retain_until).toBeDefined();
  });

  it('checks the configured bucket instead of the default convention', async () => {
    mock_ready_bucket();
    const service = make_service(make_config({ s3_bucket: 'acme-compliance-archive' }));

    const result = await service.check_storage('tenant-1');

    expect(result.bucket).toBe('acme-compliance-archive');
    expect(mock_s3.send.mock.calls[0]?.[0].input).toEqual({ Bucket: 'acme-compliance-archive' });
  });

  it('rejects an unusable configured bucket name rather than querying S3', async () => {
    const service = make_service(make_config({ s3_bucket: 'Not A Bucket' }));

    await expect(service.check_storage('tenant-1')).rejects.toThrow(/Invalid s3_bucket/);
    expect(mock_s3.send).not.toHaveBeenCalled();
  });
});
