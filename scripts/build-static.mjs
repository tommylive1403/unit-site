import { cpSync, mkdirSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
const root = fileURLToPath(new URL('../', import.meta.url));
const out = join(root, 'dist');
rmSync(out, { recursive: true, force: true });
mkdirSync(out);
for (const item of ['index.html','style.css','site.js','analytics.js','robots.txt','sitemap.xml','logo.png','logo-mini.svg','og-cover.jpg','.nojekyll','assets','fonts','media','donaty','grafik']) {
  cpSync(join(root,item),join(out,item),{recursive:true});
}
cpSync(join(root,'index.html'), join(out,'static-site.html'));
console.log('Static candidate built in dist');
