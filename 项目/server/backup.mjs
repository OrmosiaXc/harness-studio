import { backupWorkspace } from './store.mjs';
const destination = process.argv[2];
if (!destination) throw Error('请提供新的 SQLite 备份文件路径');
backupWorkspace(destination);
console.log('工作区已备份至', destination);
