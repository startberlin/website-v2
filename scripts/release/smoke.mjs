import { pathToFileURL } from 'node:url';
import { assertRedirectLocation, legacyCampaignRedirects, pageRoutes } from './routes.mjs';
import { vercelGet } from './http.mjs';
import { deploymentHealth } from './identity.mjs';
import { assertSecurityHeaders, assertSecurityPolicyVersion } from './security-headers.mjs';

export async function smoke(base, { commit = null, tree = null, jobs = 'optional', metrics = null, newsletter = null, preview = false, publicAccess = false } = {}) {
  const origin = new URL(base);
  const local = ['127.0.0.1', 'localhost', '[::1]'].includes(origin.hostname);
  if (origin.username || origin.password || origin.pathname !== '/' || origin.search || origin.hash || (!local && (origin.protocol !== 'https:' || !(origin.hostname.endsWith('.vercel.app') || ['staging.start-berlin.com', 'www.start-berlin.com'].includes(origin.hostname))))) throw new Error('Smoke checks require an exact allowed deployment origin.');
  const headers = {};
  if (!local && !publicAccess && process.env.VERCEL_AUTOMATION_BYPASS_SECRET) headers['x-vercel-protection-bypass'] = process.env.VERCEL_AUTOMATION_BYPASS_SECRET;
  async function get(path, expected) {
    const target = new URL(path, origin);
    if (target.origin !== origin.origin) throw new Error('Smoke checks must stay on the selected deployment.');
    const response = !local && !publicAccess && process.env.VERCEL_CLI
      ? await vercelGet(target)
      : await fetch(target, { headers, redirect: 'manual', signal: AbortSignal.timeout(30_000) });
    if (!expected.includes(response.status)) throw new Error(`${path}: expected ${expected.join('/')} but got ${response.status}.`);
    assertSecurityHeaders(response.headers, path);
    if (preview && response.headers.get('x-robots-tag') !== 'noindex, nofollow') throw new Error(`${path}: preview indexing is not blocked.`);
    return response;
  }
  const stableAlias = ['staging.start-berlin.com', 'www.start-berlin.com'].includes(origin.hostname);
  const identity = await deploymentHealth(() => get('/api/health', [200]), { commit, tree }, { waitForSource: publicAccess && stableAlias });
  if (identity.deploymentCredentialsExposed !== false) throw new Error('Deployment-management credentials must not be present in application runtime.');
  if (!['disabled', 'configured'].includes(identity.jobboardMetrics) || (metrics && identity.jobboardMetrics !== metrics)) throw new Error('Jobboard measurement configuration does not match the release target.');
  if (newsletter && identity.newsletterSignup !== newsletter) throw new Error('Newsletter configuration does not match the release target.');
  if (identity.nodeMajor !== Number(process.versions.node.split('.')[0])) throw new Error('Deployment Node major differs from the tested CI runtime.');
  let jobsAvailable = false;
  const routes = pageRoutes();
  for (const path of routes) {
    const response = await get(path, path === '/jobs' && jobs !== 'required' ? [200, 503] : [200]);
    if (path === '/jobs') jobsAvailable = response.status === 200;
    const html = await response.text();
    assertSecurityPolicyVersion(html, path);
    if ((html.match(/<main\b/g) || []).length !== 1 || (html.match(/<h1\b/g) || []).length !== 1) throw new Error(`${path}: missing or duplicated page landmarks.`);
    if (path === '/jobs/submit' && (/<form\b[^>]*\baction=["']\/api\/jobboard\/submissions["']/i.test(html) || !html.includes('href="/partners#get-in-touch"'))) {
      throw new Error('The employer page must show a contact option before its interactive submission form is ready.');
    }
  }
  for (const [path, destination] of [
    ['/legal/legal-notice.html', '/legal-notice'],
    ['/legal/privacy.html', '/privacy-policy'],
    ['/jobs/privacy', '/privacy-policy#jobboard-privacy'],
    ...legacyCampaignRedirects,
  ]) {
    const response = await get(path, [301]);
    assertRedirectLocation(response, origin, path, destination);
  }
  for (const path of ['/404', '/404.html', '/security-smoke-missing-route.html']) {
    const response = await get(path, [404]);
    const html = await response.text();
    assertSecurityPolicyVersion(html, path);
    if (!/<meta name="robots" content="noindex, follow"/.test(html) || /<link rel="canonical"/.test(html)) {
      throw new Error(`${path}: the error page must be noindex and omit the canonical URL.`);
    }
  }
  console.log(`Smoke checks passed for ${routes.length} current pages. Jobs: ${jobsAvailable ? 'available' : 'controlled unavailable state (not backend acceptance)'}.`);
  return { jobsAvailable };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    await smoke(process.env.DEPLOYMENT_URL, { commit: process.env.RELEASE_COMMIT_SHA || null, tree: process.env.RELEASE_TREE_SHA || null, jobs: process.env.SMOKE_JOBS || 'optional', metrics: process.env.SMOKE_JOBBOARD_METRICS || null, newsletter: process.env.SMOKE_NEWSLETTER_SIGNUP || null, preview: process.env.SMOKE_PREVIEW === 'true', publicAccess: process.env.SMOKE_PUBLIC === 'true' });
  } catch (error) { console.error(error.message); process.exitCode = 1; }
}
