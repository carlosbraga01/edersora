# Edersora - Sora Video Downloader

Aplicação web para fazer download de vídeos gerados pelo Sora (ChatGPT).

## Deploy no Railway

Este projeto está configurado para deploy automático no Railway.

### Pré-requisitos
- Node.js 18+
- Conta no Railway

### Passos para deploy

1. **Fazer upload do projeto**
   - Conecte seu repositório GitHub ao Railway
   - Ou faça upload direto dos arquivos

2. **Configurar variáveis de ambiente (se necessário)**
   - Railway irá definir automaticamente a porta

3. **Deploy automático**
   - O Railway irá instalar dependências e iniciar o servidor
   - Health check disponível em `/health`

### Estrutura do projeto
```
├── public/
│   └── index.html          # Frontend
├── server.js               # Backend Express
├── package.json            # Dependências
├── railway.json            # Configuração Railway
└── .gitignore              # Arquivos ignorados
```

### Funcionalidades
- Extração de URLs de vídeos do Sora usando parsing HTML
- Download streaming de vídeos com headers realistas
- Interface web responsiva
- Health check para monitoramento
- **Otimizado para Railway** (sem Puppeteer)

### Tecnologias
- Node.js + Express
- Cheerio para parsing HTML
- Axios para requisições HTTP
- Streaming direto sem salvar arquivos
