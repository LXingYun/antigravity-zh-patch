import fs from 'node:fs';
const names=['adapter-2.25.0.json','adapter-2.26.0-win32-x64.json','adapter-2.27.0-darwin-arm64.json','adapter-2.28.0-darwin-arm64.json','adapter-2.28.1-darwin-arm64.json','adapter-2.29.0-darwin-arm64.json','adapter-2.32.1-darwin-arm64.json','adapter-2.33.0-darwin-arm64.json','adapter-2.33.0-win32-x64.json','adapter-2.34.0-darwin-arm64.json','adapter-2.34.0-win32-x64.json','adapter-2.35.2-win32-x64.json','adapter-2.37.0-win32-x64.json','adapter-2.38.0-win32-x64.json','adapter-2.39.0-darwin-arm64.json','adapter-2.39.0-win32-x64.json'];
const adapterFiles=new WeakMap();
const adapters=names.map(name=>{
  const adapter=JSON.parse(fs.readFileSync(new URL('../data/'+name,import.meta.url),'utf8'));
  adapterFiles.set(adapter,name);
  return adapter;
});
export function adapterFile(adapter) {
  return adapterFiles.get(adapter)||`adapter-${adapter.version}-${adapter.platform}-${adapter.arch}.json`;
}
export function selectAdapter(platform,arch,version) {
  const adapter=adapters.find(a=>a.platform===platform&&a.arch===arch&&a.version===version);
  if(!adapter)throw Error(`不支持 ${platform}/${arch} ${version}，拒绝使用旧补丁覆盖。`);
  return adapter;
}
