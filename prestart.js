// Rebuild if any native source, UI file or generated output is missing or stale.
process.chdir(__dirname);
const fs = require('node:fs');
const {createHash} = require('node:crypto');
function fresh(){
  try{
    const report = require('./store/generated/build.json');
    const sources = report.sources;
    const hash = name=>createHash('sha256').update(fs.readFileSync(name)).digest('hex');
    for(const name of ['index.html','assets/styles.css','assets/studio.js','catalog.py']){
      if(!sources[name] || (name!=='catalog.py' && hash(name)!==sources[name]))return false;
    }
    for(const [file,sha] of Object.entries(sources))if(hash('store/'+file)!==sha)return false;
    for(const [file,asset] of Object.entries(report.assets)){
      if(hash('store/generated/'+file)!==asset.sha256)return false;
    }
    return true;
  }catch{return false;}
}
if(!fresh())require('node:child_process').execSync('npm run build',{stdio:'inherit'});
