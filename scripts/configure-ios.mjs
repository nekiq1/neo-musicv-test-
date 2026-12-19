import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
const file = resolve(import.meta.dirname, '..', 'ios/App/App/Info.plist');
let plist;
try { plist = await readFile(file, 'utf8'); }
catch { console.error('iOS platform is not generated yet. Run cap:add:ios first.'); process.exit(1); }
plist = plist.replace(/(<key>CFBundleDisplayName<\/key>\s*<string>)[\s\S]*?(<\/string>)/, '$1neo-music$2');
if (!plist.includes('<key>UIBackgroundModes</key>')) {
  plist = plist.replace(/<\/dict>\s*<\/plist>/, '  <key>UIBackgroundModes</key>\n  <array>\n    <string>audio</string>\n  </array>\n</dict>\n</plist>');
} else if (!/<key>UIBackgroundModes<\/key>\s*<array>[\s\S]*?<string>audio<\/string>/.test(plist)) {
  plist = plist.replace(/(<key>UIBackgroundModes<\/key>\s*<array>)/, '$1\n    <string>audio</string>');
}
await writeFile(file, plist);
