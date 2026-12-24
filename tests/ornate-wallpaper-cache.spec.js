const {test,expect}=require('@playwright/test');
const fs=require('node:fs');
const path=require('node:path');
test('new dark wallpaper is a local asset included in the offline shell',()=>{
  const folder=path.join(__dirname,'..');
  const worker=fs.readFileSync(path.join(folder,'sw.js'),'utf8');
  expect(worker).toContain('"./images/background-dark-ornate.jpg"');
  const jpg=fs.readFileSync(path.join(folder,'images/background-dark-ornate.jpg'));
  expect(jpg.subarray(0,2).toString('hex')).toBe('ffd8');
  expect(jpg.length).toBeGreaterThan(10000);
});
