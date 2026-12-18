import { mkdir, copyFile, cp } from 'node:fs/promises';
await mkdir('dist', { recursive: true });
for (const name of ['index.html', 'style.css', 'app.js', 'questions.js', 'exam-guard.js','javascript-exam.js']) {
  await copyFile(name, `dist/${name}`);
}
await cp('assets', 'dist/assets', { recursive: true });
await cp('exams','dist/exams',{recursive:true});
await copyFile('.nojekyll', 'dist/.nojekyll');
console.log('Готово: статический сайт в dist.');
