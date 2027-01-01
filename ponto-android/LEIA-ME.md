# Ponto 8h24: app Android

O app é o mesmo da pasta `../ponto/`. Aqui fica só o que o Android precisa.

- `montar.mjs` copia o app de `../ponto/` e troca o que é diferente no celular.
- `nativo.js` são os lembretes do Android, o envio da cópia dos dados e o botão Voltar.
- `android/` é o projeto do Capacitor.

**Para gerar o APK:** mude qualquer coisa em `ponto/` e envie para o GitHub. A compilação roda sozinha (aba Actions, "APK do Ponto") e troca o arquivo em Releases, "Ponto 8h24 (APK)".

**Não apague** o rascunho "Chave do app Ponto" em Releases. Sem ele, o celular não aceita a versão nova por cima da velha.

No computador, com Node 24 e Android Studio: `npm ci`, `npm run montar`, `npm run abrir`.
