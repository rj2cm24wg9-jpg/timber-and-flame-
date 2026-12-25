/**
 * node-postgres already treats `sslmode=require` as full certificate checking,
 * but warns on every connection that this will change in its next major version.
 * Saying `verify-full` outright keeps today's behaviour and silences the warning.
 */
export function explicitSslMode(url: string | undefined): string | undefined {
  if (!url || /[?&]uselibpqcompat=true/.test(url)) return url;
  return url.replace(/([?&]sslmode=)(prefer|require|verify-ca)(?=&|$)/, "$1verify-full");
}
