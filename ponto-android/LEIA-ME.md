# Ponto 8h24: app Android

O app é o mesmo da pasta `../ponto/`. Aqui fica só o que o Android precisa.

- `montar.mjs` copia o app de `../ponto/` e troca o que é diferente no celular.
- `nativo.js` são os lembretes do Android, o envio da cópia dos dados e o botão Voltar.
- `guarda.js` grava cada batida no disco na hora, para não se perder se o app for fechado em seguida.
- `android/.../br/lohan/ponto/` é o alarme: marca a hora, toca por conta própria e mostra o aviso.
- `android/` é o projeto do Capacitor.
- `testes/android.mjs` é o teste num Android de verdade.

**Para gerar o APK:** mude qualquer coisa em `ponto/` e envie para o GitHub. A compilação roda sozinha (aba Actions, "APK do Ponto") e troca o arquivo em Releases, "Ponto 8h24 (APK)".

**Para testar antes:** envie a mudança para o ramo `alarme`, ou use "Run workflow" em "Testar o APK do Ponto num Android". Ele instala o app no Android 14, 15 e 16 e confere o alarme. O resultado fica nos ramos `resultado-teste-...`.

**Não apague** o rascunho "Chave do app Ponto" em Releases. Sem ele, o celular não aceita a versão nova por cima da velha.

No computador, com Node 24 e Android Studio: `npm ci`, `npm run montar`, `npm run abrir`.
