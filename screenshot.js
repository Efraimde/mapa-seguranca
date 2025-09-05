const puppeteer = require('puppeteer');
const path = require('path');

(async () => {
  // Caminho para o seu arquivo HTML
  const filePath = `file:${path.join(__dirname, 'index.html')}`;

  // Abrir o navegador
  const browser = await puppeteer.launch();
  const page = await browser.newPage();

  // Abrir a página
  await page.goto(filePath, { waitUntil: 'networkidle0' });

  // Ajusta a largura da página (opcional)
  await page.setViewport({ width: 1200, height: 800 });

  // Captura a tela inteira
  await page.screenshot({ path: 'projeto-completo.png', fullPage: true });

  console.log('Screenshot completa gerada: projeto-completo.png');

  await browser.close();
})();
