const MIN_BUCKET_LENGTH = 3;
const MAX_BUCKET_LENGTH = 63;
const ALLOWED_CHARS_RE = /^[a-z0-9.-]+$/;
const EDGES_RE = /^[a-z0-9].*[a-z0-9]$/;
const IPV4_RE = /^\d{1,3}(\.\d{1,3}){3}$/;

/** Namespaces AWS reserves for access points, directory buckets, and Punycode. */
const RESERVED_PREFIXES = ['xn--', 'sthree-', 'amzn-s3-demo-'];
const RESERVED_SUFFIXES = ['-s3alias', '--ol-s3', '.mrap', '--x-s3'];

/**
 * Checks a bucket name against the S3 general-purpose naming rules.
 * Returns an error message, or null when the name is acceptable.
 *
 * Worth checking eagerly rather than letting S3 answer: a malformed or
 * doubly-addressed bucket is usually first touched by a bodyless HeadBucket,
 * and the AWS SDK has no error schema to deserialize for those -- it surfaces
 * them as a bare "UnknownError" with no mention of the bucket at all.
 */
export function validate_bucket_name(name: string): string | null {
  if (name.length < MIN_BUCKET_LENGTH || name.length > MAX_BUCKET_LENGTH) {
    return `must be ${MIN_BUCKET_LENGTH}-${MAX_BUCKET_LENGTH} characters long`;
  }
  if (!ALLOWED_CHARS_RE.test(name)) {
    return 'must contain only lowercase letters, digits, dots, and hyphens';
  }
  if (!EDGES_RE.test(name)) {
    return 'must begin and end with a letter or a digit';
  }
  if (name.includes('..')) {
    return 'must not contain two adjacent dots';
  }
  if (IPV4_RE.test(name)) {
    return 'must not be formatted as an IP address';
  }

  const prefix = RESERVED_PREFIXES.find((p) => name.startsWith(p));
  if (prefix !== undefined) {
    return `must not start with "${prefix}", which S3 reserves`;
  }

  const suffix = RESERVED_SUFFIXES.find((s) => name.endsWith(s));
  if (suffix !== undefined) {
    return `must not end with "${suffix}", which S3 reserves`;
  }

  return null;
}

/** Throws a descriptive error when a configured bucket name is unusable. */
export function assert_valid_bucket_name(name: string, source: string): void {
  const problem = validate_bucket_name(name);
  if (problem !== null) {
    throw new Error(`Invalid ${source} "${name}": ${problem}`);
  }
}
