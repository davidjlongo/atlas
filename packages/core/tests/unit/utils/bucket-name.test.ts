import { describe, it, expect } from 'vitest';
import { validate_bucket_name, assert_valid_bucket_name } from '@/utils/bucket-name';

describe('validate_bucket_name', () => {
  it.each([
    'atlas-5132ced3-93dd-42d4-bea7-6c24ffe885ca',
    'acme-compliance-archive',
    'a1b',
    'my.bucket.name',
    `${'a'.repeat(63)}`,
  ])('accepts %s', (name) => {
    expect(validate_bucket_name(name)).toBeNull();
  });

  it.each([
    ['ab', 'too short'],
    ['a'.repeat(64), 'too long'],
    ['Acme-Archive', 'uppercase'],
    ['acme_archive', 'underscore'],
    ['-acme-archive', 'leading hyphen'],
    ['acme-archive-', 'trailing hyphen'],
    ['.acme', 'leading dot'],
    ['acme..archive', 'adjacent dots'],
    ['192.168.0.1', 'IP address form'],
    ['xn--acme-archive', 'reserved prefix'],
    ['sthree-acme', 'reserved prefix'],
    ['acme-archive-s3alias', 'reserved suffix'],
    ['acme-archive--ol-s3', 'reserved suffix'],
  ])('rejects %s (%s)', (name) => {
    expect(validate_bucket_name(name)).not.toBeNull();
  });
});

describe('assert_valid_bucket_name', () => {
  it('passes a valid name through silently', () => {
    expect(() => assert_valid_bucket_name('acme-archive', 's3_bucket')).not.toThrow();
  });

  it('names both the setting and the offending value', () => {
    expect(() => assert_valid_bucket_name('Acme Archive', 's3_bucket')).toThrow(
      /Invalid s3_bucket "Acme Archive"/,
    );
  });
});
