---
name: web-design-guidelines
description: Revisar interface, acessibilidade e experiência do Sitelead ou da apresentação usando critérios versionados de interface web.
metadata:
  author: vercel
  version: "1.0.0-sitelead.1"
---

# Revisão de interface do Sitelead

Use a cópia local [Web Interface Guidelines](references/web-interface-guidelines.md). Origem, commit e SHA-256 estão em [source.json](references/source.json). Não substitua os critérios por uma versão remota durante uma revisão; uma atualização deve ser uma alteração explícita, com diff e nova origem registrada.

Identifique os arquivos relevantes pela tarefa e pela estrutura do projeto; pergunte apenas se houver ambiguidade material. Leia o código, aplique os critérios pertinentes à interface Electron ou à apresentação e inspecione a interface renderizada quando isso for necessário para confirmar um achado. Regras de roteamento web/SSR não se aplicam automaticamente ao desktop.

Relate problemas concretos com gravidade, arquivo:linha, impacto e correção sugerida. Diferencie achados confirmados de verificações que não foi possível executar. Regras e formato da raiz do projeto prevalecem sobre o formato da referência. Use dados fictícios em capturas e registre a revisão utilizada.
