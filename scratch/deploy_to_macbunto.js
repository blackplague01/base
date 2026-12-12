const { execSync } = require('child_process');
const path = require('path');
const fs = require('fs');

const sshKey = `${process.env.USERPROFILE}\\.ssh\\raven_node_ed25519`;
const host = 'desktop@192.168.15.42';

function deployApp(appDir, appId) {
  console.log(`\n🚀 [Deploy] Preparando bundle limpo de ${appId}...`);
  const tarFile = `C:\\Users\\marcu\\Raven\\scratch\\bundle_${appId}.tar.gz`;
  if (fs.existsSync(tarFile)) fs.unlinkSync(tarFile);

  // Compacta usando tar excluindo node_modules, .git e candidates pesados
  const cmdTar = `tar --exclude="node_modules" --exclude=".git" --exclude="candidates" -czf "${tarFile}" -C "${appDir}" .`;
  console.log(`  Compactando: ${cmdTar}`);
  execSync(cmdTar, { stdio: 'inherit' });

  const stats = fs.statSync(tarFile);
  console.log(`  Tamanho do pacote: ${(stats.size / (1024 * 1024)).toFixed(2)} MB`);

  console.log(`  Transferindo bundle para ${host}:~/raven/apps/${appId}/...`);
  execSync(`ssh -i "${sshKey}" ${host} "mkdir -p ~/raven/apps/${appId}"`, { stdio: 'inherit' });
  execSync(`scp -i "${sshKey}" "${tarFile}" ${host}:/tmp/bundle_${appId}.tar.gz`, { stdio: 'inherit' });

  console.log(`  Descompactando no Macbunto...`);
  execSync(`ssh -i "${sshKey}" ${host} "tar -xzf /tmp/bundle_${appId}.tar.gz -C ~/raven/apps/${appId}/ && rm -f /tmp/bundle_${appId}.tar.gz"`, { stdio: 'inherit' });

  if (fs.existsSync(tarFile)) fs.unlinkSync(tarFile);
  console.log(`✅ [Deploy] ${appId} atualizado com sucesso no Macbunto!`);
}

deployApp('C:\\Users\\marcu\\Raven\\apps\\fbx-forge', 'fbx-forge');
deployApp('C:\\Users\\marcu\\Raven\\apps\\dark', 'dark');
console.log('\n🎉 Todos os deploys concluídos no Macbunto!');
