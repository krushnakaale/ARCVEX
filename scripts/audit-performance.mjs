import { chromium } from '@playwright/test';
import lighthouse from 'lighthouse';

const port = 9228;
const chrome = await chromium.launch({channel:'chromium',args:[`--remote-debugging-port=${port}`]});
try {
  const result = await lighthouse(process.argv[2] ?? 'http://localhost:4180', {
    port, logLevel:'error', onlyCategories:['performance','accessibility','best-practices','seo'],
  });
  if (!result || result.lhr.runtimeError) throw new Error(result?.lhr.runtimeError?.message ?? 'No Lighthouse result.');
  const { categories, audits } = result.lhr;
  console.log(JSON.stringify({
    categories: Object.fromEntries(Object.entries(categories).map(([id,category]) => [id,Math.round(category.score * 100)])),
    lcpMs: Math.round(audits['largest-contentful-paint'].numericValue),
    cls: audits['cumulative-layout-shift'].numericValue,
    findings: Object.values(audits).filter(audit => audit.score !== null && audit.score < 1 && audit.scoreDisplayMode !== 'informative').map(audit => ({id:audit.id,score:audit.score})),
  },null,2));
} finally {
  await chrome.close();
}
