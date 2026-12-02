import fs from 'node:fs';

const read = path => fs.readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const config = read('src/data/team.ts');
const screen = read('src/screens/team-screen.tsx');
const expected = [
  ['Kareem Ahmed', 'Web & Mobile Development', 'تطوير الويب وتطبيقات الهاتف'],
  ['Youssef Abdullah', 'AI & Hardware', 'الذكاء الاصطناعي والأجهزة'],
  ['Youssef Ali', 'Backend Development', 'تطوير الأنظمة الخلفية'],
  ['Yahya Mohamed', 'Data Analysis', 'تحليل البيانات'],
  ['Mohamed Mahmoud', 'Cloud Engineering', 'هندسة الحوسبة السحابية'],
  ['Hossam Emad', 'Backend & Mobile Development', 'تطوير الأنظمة الخلفية وتطبيقات الهاتف'],
];
const configuredMembers = config.match(/\{ id: '[^']+', order: \d+, name: \{ en: '[^']+' \}, role: \{ en: '[^']+', ar: '[^']+' \}, links: \{\} \}/g) ?? [];
if (configuredMembers.length !== 6) throw new Error(`Expected exactly six fully configured team members; found ${configuredMembers.length}`);
for (const [index, [name, roleEn, roleAr]] of expected.entries()) {
  const exactEntry = `order: ${index + 1}, name: { en: '${name}' }, role: { en: '${roleEn}', ar: '${roleAr}' }, links: {}`;
  if (!config.includes(exactEntry)) throw new Error(`Incorrect order or approved bilingual role for ${name}`);
}
if (/pending approval|pending-approval|rolePending/i.test(config + screen)) throw new Error('Pending-approval role placeholder remains');
for (const behavior of ["platform=\"linkedin\"", "platform=\"github\"", 'accessibilityState={{ disabled: !enabled }}', 'size={21}']) {
  if (!screen.includes(behavior)) throw new Error(`Team social row missing ${behavior}`);
}
if ((screen.match(/<SocialIcon platform=/g) ?? []).length !== 2) throw new Error('Each member row must render exactly two social icons');
if (!config.includes("host === 'linkedin.com'") || !config.includes("host === 'github.com'")) throw new Error('Professional profile validation missing');
if (screen.includes('projectSupervisors') || screen.includes('<Modal')) throw new Error('Grid/details/supervisor UI was restored');
console.log('Six exact bilingual roles and disabled-by-default social profiles verified');
