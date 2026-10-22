const fs = require('fs');
const path = require('path');
const https = require('https');

const screens = [
  {
    title: "Configuracion",
    url: "https://contribution.usercontent.google.com/download?c=CgthaWRhX2NvZGVmeBJ8Eh1hcHBfY29tcGFuaW9uX2dlbmVyYXRlZF9maWxlcxpbCiVodG1sXzAwMDY1NmE4ZDM3NWU0NzcwMmQzZmMxODM5M2JmYzdjEgsSBxDYibXgjxkYAZIBJAoKcHJvamVjdF9pZBIWQhQxMTA0NDA2MjM4NTkwNDk3NzU5MQ&filename=&opi=89354086"
  },
  {
    title: "Buscador",
    url: "https://contribution.usercontent.google.com/download?c=CgthaWRhX2NvZGVmeBJ8Eh1hcHBfY29tcGFuaW9uX2dlbmVyYXRlZF9maWxlcxpbCiVodG1sXzAwMDY1NmE4ZDM5ZmU5NjUwMWE2MmQxMjA1MDkwZWE4EgsSBxDYibXgjxkYAZIBJAoKcHJvamVjdF9pZBIWQhQxMTA0NDA2MjM4NTkwNDk3NzU5MQ&filename=&opi=89354086"
  },
  {
    title: "Pantalla_de_Error",
    url: "https://contribution.usercontent.google.com/download?c=CgthaWRhX2NvZGVmeBJ8Eh1hcHBfY29tcGFuaW9uX2dlbmVyYXRlZF9maWxlcxpbCiVodG1sXzAwMDY1NmE4ZDMzNjA3ODMwMmE5YWMzMzE0MDgxYjkyEgsSBxDYibXgjxkYAZIBJAoKcHJvamVjdF9pZBIWQhQxMTA0NDA2MjM4NTkwNDk3NzU5MQ&filename=&opi=89354086"
  },
  {
    title: "Notificaciones",
    url: "https://contribution.usercontent.google.com/download?c=CgthaWRhX2NvZGVmeBJ8Eh1hcHBfY29tcGFuaW9uX2dlbmVyYXRlZF9maWxlcxpbCiVodG1sXzAwMDY1NmE4ZDQzNDA4NTcwMzM4NTgwZWVkMzZjZTQzEgsSBxDYibXgjxkYAZIBJAoKcHJvamVjdF9pZBIWQhQxMTA0NDA2MjM4NTkwNDk3NzU5MQ&filename=&opi=89354086"
  },
  {
    title: "DriveSync_Cloud_Management_App",
    url: "https://contribution.usercontent.google.com/download?c=CgthaWRhX2NvZGVmeBJ8Eh1hcHBfY29tcGFuaW9uX2dlbmVyYXRlZF9maWxlcxpbCiVodG1sXzAwMDY1NmE4ZTQzMDk4YTcwMzgzOTQwYzllMDg0NzFkEgsSBxDYibXgjxkYAZIBJAoKcHJvamVjdF9pZBIWQhQxMTA0NDA2MjM4NTkwNDk3NzU5MQ&filename=&opi=89354086"
  },
  {
    title: "Pantalla_Principal",
    url: "https://contribution.usercontent.google.com/download?c=CgthaWRhX2NvZGVmeBJ8Eh1hcHBfY29tcGFuaW9uX2dlbmVyYXRlZF9maWxlcxpbCiVodG1sXzAwMDY1NmE4ZDM1YzQ2MzAwMWE2MmQ1NmZjMDNlZjNhEgsSBxDYibXgjxkYAZIBJAoKcHJvamVjdF9pZBIWQhQxMTA0NDA2MjM4NTkwNDk3NzU5MQ&filename=&opi=89354086"
  },
  {
    title: "Bienvenida",
    url: "https://contribution.usercontent.google.com/download?c=CgthaWRhX2NvZGVmeBJ8Eh1hcHBfY29tcGFuaW9uX2dlbmVyYXRlZF9maWxlcxpbCiVodG1sXzAwMDY1NmE4ZDM0OWJkNmYwMzgzYTZhMGEwMDE4MGY2EgsSBxDYibXgjxkYAZIBJAoKcHJvamVjdF9pZBIWQhQxMTA0NDA2MjM4NTkwNDk3NzU5MQ&filename=&opi=89354086"
  },
  {
    title: "Explorador_de_Carpetas",
    url: "https://contribution.usercontent.google.com/download?c=CgthaWRhX2NvZGVmeBJ8Eh1hcHBfY29tcGFuaW9uX2dlbmVyYXRlZF9maWxlcxpbCiVodG1sXzAwMDY1NmE4ZDM4NTIwMWUwMWE2MDM4MzBkMjY4MWRlEgsSBxDYibXgjxkYAZIBJAoKcHJvamVjdF9pZBIWQhQxMTA0NDA2MjM4NTkwNDk3NzU5MQ&filename=&opi=89354086"
  },
  {
    title: "Progreso_de_Sincronizacion",
    url: "https://contribution.usercontent.google.com/download?c=CgthaWRhX2NvZGVmeBJ8Eh1hcHBfY29tcGFuaW9uX2dlbmVyYXRlZF9maWxlcxpbCiVodG1sXzAwMDY1NmE4ZDNhYjlhMGQwNzc5OWU0ZTQ2MTIwNWNkEgsSBxDYibXgjxkYAZIBJAoKcHJvamVjdF9pZBIWQhQxMTA0NDA2MjM4NTkwNDk3NzU5MQ&filename=&opi=89354086"
  },
  {
    title: "Vista_de_Contenido",
    url: "https://contribution.usercontent.google.com/download?c=CgthaWRhX2NvZGVmeBJ8Eh1hcHBfY29tcGFuaW9uX2dlbmVyYXRlZF9maWxlcxpbCiVodG1sXzAwMDY1NmE4ZDM2N2FjZmMwMzM4NDcwNDRiMzI5MjBlEgsSBxDYibXgjxkYAZIBJAoKcHJvamVjdF9pZBIWQhQxMTA0NDA2MjM4NTkwNDk3NzU5MQ&filename=&opi=89354086"
  },
  {
    title: "Configuracion_de_Carpeta",
    url: "https://contribution.usercontent.google.com/download?c=CgthaWRhX2NvZGVmeBJ8Eh1hcHBfY29tcGFuaW9uX2dlbmVyYXRlZF9maWxlcxpbCiVodG1sXzAwMDY1NmE4ZDMyMTNmNzcwMWVlNWJmZGU4MzNlOGIyEgsSBxDYibXgjxkYAZIBJAoKcHJvamVjdF9pZBIWQhQxMTA0NDA2MjM4NTkwNDk3NzU5MQ&filename=&opi=89354086"
  }
];

const targetDir = path.join(__dirname, 'stitch_designs');
if (!fs.existsSync(targetDir)) {
  fs.mkdirSync(targetDir);
}

function download(url, dest) {
  return new Promise((resolve, reject) => {
    const file = fs.createWriteStream(dest);
    https.get(url, (response) => {
      if (response.statusCode !== 200) {
        reject(new Error(`Failed to get '${url}' (Status: ${response.statusCode})`));
        return;
      }
      response.pipe(file);
      file.on('finish', () => {
        file.close(resolve);
      });
    }).on('error', (err) => {
      fs.unlink(dest, () => {});
      reject(err);
    });
  });
}

async function main() {
  console.log("Starting screens download...");
  for (const screen of screens) {
    const dest = path.join(targetDir, `${screen.title}.html`);
    console.log(`Downloading ${screen.title} to ${dest}...`);
    try {
      await download(screen.url, dest);
      console.log(`Successfully downloaded ${screen.title}`);
    } catch (err) {
      console.error(`Error downloading ${screen.title}:`, err.message);
    }
  }
  console.log("Done!");
}

main();
